// Microphone recording and speech playback in the browser.
import { LISTENING, WHILE_PLAYING, newVad, vadStep } from "./vad";

// Chrome and Android record webm/opus; iOS Safari records mp4. Sarvam accepts both.
export function pickMimeType(isSupported: (type: string) => boolean) {
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find(isSupported);
}

export type Mic = {
  stream: MediaStream;
  /** Background level of the room, learned at the start and updated between turns. */
  noise: number;
  /** Current loudness, RMS from 0 to 1. */
  level: () => number;
  close: () => void;
};

/** Opens the mic for a whole call. Call it inside the tap: iOS starts an AudioContext made later as suspended. */
export async function openMic(): Promise<Mic> {
  const ctx = new AudioContext();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (err) {
    void ctx.close();
    throw err;
  }
  void ctx.resume();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const level = () => {
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const x of samples) sum += x * x;
    return Math.sqrt(sum / samples.length);
  };
  const mic: Mic = {
    stream,
    noise: 0,
    level,
    close: () => {
      stream.getTracks().forEach((t) => t.stop()); // turns the mic light off
      void ctx.close();
    },
  };
  // Learn the room's background level before the user starts talking.
  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, 50));
    mic.noise += level() / 6;
  }
  return mic;
}

function startRecorder(stream: MediaStream, mimeType: string | undefined) {
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
  });
  recorder.start();
  return {
    startedAt: performance.now(),
    stop: () => {
      if (recorder.state !== "inactive") recorder.stop();
      return done;
    },
  };
}

const MAX_CLIP_MS = 28_000; // Sarvam REST speech-to-text takes up to 30 s
const RESTART_MS = 5_000; // while nobody talks, restart so a clip never starts with long silence
const IDLE_MS = 60_000;

/**
 * Records one thing the user says: the clip runs from before they start talking until they
 * pause. Resolves null when the call is aborted or nobody talks for a minute.
 */
export function recordTurn(
  mic: Mic,
  o: { signal: AbortSignal; whilePlaying: () => boolean; onSpeech: () => void },
): Promise<Blob | null> {
  if (o.signal.aborted) return Promise.resolve(null);
  const mimeType = pickMimeType((t) => MediaRecorder.isTypeSupported(t));
  return new Promise((resolve) => {
    let rec = startRecorder(mic.stream, mimeType);
    let vad = newVad(mic.noise);
    let last = performance.now();
    let idleSince = last;
    let speaking = false;

    const finish = (keep: boolean) => {
      clearInterval(timer);
      o.signal.removeEventListener("abort", abort);
      mic.noise = vad.noise;
      const clip = rec.stop();
      if (keep) void clip.then(resolve);
      else resolve(null);
    };
    const abort = () => finish(false);
    o.signal.addEventListener("abort", abort, { once: true });

    const timer = setInterval(() => {
      const now = performance.now();
      const [next, event] = vadStep(vad, mic.level(), now - last, o.whilePlaying() ? WHILE_PLAYING : LISTENING);
      vad = next;
      last = now;
      if (event === "start") {
        speaking = true;
        o.onSpeech();
      }
      if (event === "end" || (speaking && now - rec.startedAt > MAX_CLIP_MS)) return finish(true);
      if (speaking) return;
      if (o.whilePlaying()) idleSince = now;
      if (now - idleSince > IDLE_MS) return finish(false);
      if (now - rec.startedAt > RESTART_MS) {
        void rec.stop();
        rec = startRecorder(mic.stream, mimeType);
      }
    }, 50);
  });
}

// iOS only lets an <audio> element play after a tap. We unlock one element during the tap
// and reuse it for the reply, which arrives seconds later.
let player: HTMLAudioElement | null = null;
let silentUrl: string | null = null;

function silentWav() {
  const samples = 800; // 0.1 s at 8 kHz, 8-bit mono
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + samples, true);
  text(8, "WAVE");
  text(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  text(36, "data");
  v.setUint32(40, samples, true);
  new Uint8Array(buf, 44).fill(128); // 8-bit silence
  return new Blob([buf], { type: "audio/wav" });
}

/** Call inside a tap or click handler. */
export function unlockAudio() {
  player ??= new Audio();
  silentUrl ??= URL.createObjectURL(silentWav());
  player.src = silentUrl;
  player.play().catch(() => {}); // a failed unlock only means the reply plays muted; text still shows
}

/** Plays the clip and calls onEnd once. Returns a function that stops playback. */
export function playAudio(clip: Blob, onEnd: () => void) {
  player ??= new Audio();
  const el = player;
  const url = URL.createObjectURL(clip);
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    el.onended = el.onerror = null;
    URL.revokeObjectURL(url);
    onEnd();
  };
  el.onended = finish;
  el.onerror = finish;
  el.src = url;
  el.play().catch(finish);
  return () => {
    el.pause();
    finish();
  };
}
