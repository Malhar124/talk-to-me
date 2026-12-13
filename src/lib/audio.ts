// Microphone recording and speech playback in the browser.

// Chrome and Android record webm/opus; iOS Safari records mp4. Sarvam accepts both.
export function pickMimeType(isSupported: (type: string) => boolean) {
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find(isSupported);
}

export type Recording = { stop: () => void; done: Promise<Blob> };

// Sarvam REST STT accepts up to 30 s; stop a little before that.
export async function startRecording(maxMs = 29_000): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
  });
  const mimeType = pickMimeType((t) => MediaRecorder.isTypeSupported(t));
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop()); // turn the mic light off
      resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
    };
  });
  recorder.start();
  const timer = setTimeout(() => recorder.state !== "inactive" && recorder.stop(), maxMs);
  return {
    stop: () => {
      clearTimeout(timer);
      if (recorder.state !== "inactive") recorder.stop();
    },
    done,
  };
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
