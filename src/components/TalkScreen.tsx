"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { openMic, playAudio, recordTurn, unlockAudio, type Mic } from "@/lib/audio";
import { ApiError, getReply, getSpeech, transcribeAudio } from "@/lib/client";
import { offlineSupportReply } from "@/lib/prompts";
import type { Persona } from "@/lib/schemas";
import { setAccessCode, useAccessCode, usePersonas } from "@/lib/storage";
import type { TurnResult } from "@/lib/turn";
import { Avatar, type AvatarState } from "./Avatar";
import { Captions, type Line } from "./Captions";
import { CrisisCard } from "./CrisisCard";
import { BackIcon, MicIcon, PhoneOffIcon, SendIcon } from "./icons";
import { NotFound } from "./NotFound";

export function TalkScreen() {
  const { id } = useParams<{ id: string }>();
  const personas = usePersonas();
  const code = useAccessCode();
  if (!personas || !code) return null;
  const persona = personas.find((p) => p.id === id);
  return persona ? <Call key={persona.id} persona={persona} code={code} /> : <NotFound />;
}

type Status = "off" | "listening" | "hearing" | "thinking" | "speaking";

const AVATAR: Record<Status, AvatarState> = {
  off: "idle",
  listening: "idle",
  hearing: "listening",
  thinking: "thinking",
  speaking: "speaking",
};

// Safety replies use one calm voice, so the user also hears that the role-play has stopped.
const SUPPORT_VOICE = { voice: "kavya", pace: 0.9, pitch: 0 } as const;

function micError(err: unknown) {
  if (!window.isSecureContext) return "Voice needs a secure (https) link. You can type below instead.";
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError")
    return "The microphone is blocked. Allow it in your browser's site settings, or type below.";
  if (name === "NotFoundError") return "No microphone found. You can type below instead.";
  return "Could not start the microphone. You can type below instead.";
}

function Call({ persona, code }: { persona: Persona; code: string }) {
  // The conversation lives in memory only. It is gone when the user leaves this screen.
  const [lines, setLines] = useState<Line[]>([]);
  const [status, setStatus] = useState<Status>("off");
  const [inCall, setInCall] = useState(false);
  const [supportMode, setSupportMode] = useState(false);
  const [notice, setNotice] = useState("");
  const [typing, setTyping] = useState(false); // only when the mic cannot be used
  const [draft, setDraft] = useState("");

  // The call loop runs across many awaits; it reads these refs, never stale state.
  const linesRef = useRef<Line[]>([]);
  const supportRef = useRef(false);
  const call = useRef<{ mic: Mic; stop: AbortController } | null>(null);
  const playback = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  const endRef = useRef<HTMLDivElement>(null);

  function addLine(line: Line) {
    linesRef.current = [...linesRef.current, line];
    setLines(linesRef.current);
  }
  function setSupport(on: boolean) {
    supportRef.current = on;
    setSupportMode(on);
  }
  function stopVoice() {
    playback.current?.();
  }

  function endCall(message = "") {
    const c = call.current;
    call.current = null;
    c?.stop.abort();
    c?.mic.close();
    stopVoice();
    if (!alive.current) return;
    setInCall(false);
    setStatus("off");
    if (message) setNotice(message);
  }

  // Leaving the screen or the app (for example, to call the helpline) ends the call and frees the mic.
  const leave = useEffectEvent(() => endCall());
  useEffect(() => {
    alive.current = true;
    const onHide = () => document.visibilityState === "hidden" && leave();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      leave();
      alive.current = false;
    };
  }, []);

  // Braces matter: newer browsers return a Promise from scrollIntoView, and React treats a
  // returned value as a cleanup function.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  function fail(err: unknown) {
    if (err instanceof ApiError && err.status === 401) return setAccessCode(null); // code changed: back to the gate
    setNotice(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
  }

  // Starts the voice reply and returns at once, so the mic can listen for an interruption.
  async function speak(result: TurnResult, signal?: AbortSignal) {
    const safety = result.mode === "support" || result.mode === "deescalate";
    const v = safety ? SUPPORT_VOICE : persona;
    let clip: Blob;
    try {
      clip = await getSpeech(
        { text: result.reply, language: result.language, voice: v.voice, pace: v.pace, pitch: v.pitch },
        code,
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return setAccessCode(null);
      if (alive.current) setNotice("The voice reply failed. You can read it above.");
      return;
    }
    if (!alive.current || signal?.aborted) return;
    stopVoice();
    setStatus("speaking");
    playback.current = playAudio(clip, () => {
      playback.current = null;
      if (alive.current) setStatus((s) => (s === "speaking" ? (call.current ? "listening" : "off") : s));
    });
  }

  // One exchange: the user's words in, the reply out as text and then voice. False on failure.
  async function respond(raw: string, languageHint?: string, signal?: AbortSignal) {
    const text = Array.from(raw.trim()).slice(0, 1000).join(""); // server limit
    const history = linesRef.current.slice(-20).map(({ role, content }) => ({ role, content }));
    addLine({ role: "user", content: text });
    setStatus("thinking");

    let result: TurnResult;
    try {
      result = await getReply({ persona, history, text, languageHint, supportMode: supportRef.current }, code);
    } catch (err) {
      if (!alive.current) return false;
      fail(err);
      const support = offlineSupportReply(text);
      if (support) {
        setSupport(true);
        addLine({ role: "assistant", content: support, mode: "support" });
      }
      return false;
    }
    if (!alive.current) return false;
    if (result.mode === "support") setSupport(true);
    addLine({ role: "assistant", content: result.reply, mode: result.mode });
    if (!signal?.aborted) await speak(result, signal);
    return true;
  }

  async function startCall() {
    if (call.current) return;
    unlockAudio(); // both must start inside the tap (iOS)
    const opening = openMic();
    setNotice("");
    let mic: Mic;
    try {
      mic = await opening;
    } catch (err) {
      setTyping(true);
      return setNotice(micError(err));
    }
    if (!alive.current) return mic.close();
    const stop = new AbortController();
    call.current = { mic, stop };
    setTyping(false);
    setInCall(true);
    setStatus("listening");

    while (!stop.signal.aborted) {
      const clip = await recordTurn(mic, {
        signal: stop.signal,
        whilePlaying: () => playback.current !== null,
        onSpeech: () => {
          stopVoice(); // the user talked over the persona
          setStatus("hearing");
        },
      });
      if (stop.signal.aborted) return;
      if (!clip) return endCall("The call ended after a minute of silence.");

      setStatus("thinking");
      let heard: Awaited<ReturnType<typeof transcribeAudio>>;
      try {
        heard = await transcribeAudio(clip, code);
      } catch (err) {
        if (stop.signal.aborted) return;
        endCall();
        return fail(err);
      }
      if (stop.signal.aborted) return;
      if (!heard.text.trim()) {
        // Probably noise. Raise the bar a little so the same noise does not trigger again.
        mic.noise = Math.max(mic.noise, mic.level());
        setStatus("listening");
        continue;
      }
      if (!(await respond(heard.text, heard.languageCode ?? undefined, stop.signal))) {
        if (!stop.signal.aborted) endCall();
        return;
      }
      if (!stop.signal.aborted && !playback.current) setStatus("listening");
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim() || status === "thinking") return;
    unlockAudio();
    stopVoice();
    setNotice("");
    setDraft("");
    void respond(draft).then(() => {
      if (alive.current && !playback.current) setStatus("off");
    });
  }

  const statusText: Record<Status, string> = {
    off: lines.length ? "" : "Talk like you would on a phone call. When you pause, they answer.",
    listening: "Listening…",
    hearing: "Listening…",
    thinking: supportMode ? "Thinking…" : `${persona.name} is thinking…`,
    speaking: `${supportMode ? "Speaking." : `${persona.name} is speaking.`}${inCall ? " Talk to interrupt." : ""}`,
  };

  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col">
      <header className="flex items-center gap-1 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <Link
          href="/"
          aria-label="Back to your personas"
          className="grid size-12 shrink-0 place-items-center rounded-full active:bg-sage"
        >
          <BackIcon />
        </Link>
        <h1 className="min-w-0 flex-1 truncate font-display text-xl font-bold">{persona.name}</h1>
      </header>

      {supportMode ? (
        <div className="px-4 pt-2">
          <CrisisCard onContinue={() => setSupport(false)} />
        </div>
      ) : (
        // Hidden when the keyboard leaves little room (Android resizes the viewport).
        <div className="flex justify-center py-4 [@media(max-height:560px)]:hidden">
          <Avatar persona={persona} size={140} state={AVATAR[status]} />
        </div>
      )}
      <p aria-live="polite" className="min-h-6 px-6 pt-1 text-center text-ink-soft">
        {statusText[status]}
      </p>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3">
        <Captions lines={lines} name={persona.name} />
        <div ref={endRef} />
      </div>

      <div className="border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {notice && (
          <p role="alert" className="pb-3 text-coral">
            {notice}
          </p>
        )}
        {typing && !inCall && (
          <form onSubmit={submit} className="mb-3 flex items-center gap-2">
            <label htmlFor="message" className="sr-only">
              Message to {persona.name}
            </label>
            <input
              id="message"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={1000}
              enterKeyHint="send"
              autoComplete="off"
              placeholder="Type what you want to say"
              className="h-12 min-w-0 flex-1 rounded-full border-2 border-line bg-white px-4 outline-none placeholder:text-ink-soft focus:border-teal"
            />
            <button
              type="submit"
              disabled={!draft.trim() || status === "thinking"}
              aria-label="Send"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-teal text-white transition-transform duration-100 active:scale-95 disabled:opacity-50"
            >
              <SendIcon />
            </button>
          </form>
        )}
        {inCall ? (
          <button
            type="button"
            onClick={() => endCall()}
            className="flex h-16 w-full items-center justify-center gap-2 rounded-full bg-ink font-display text-lg font-bold text-white transition-transform duration-100 active:scale-[0.98]"
          >
            <PhoneOffIcon />
            End call
          </button>
        ) : (
          <button
            type="button"
            onClick={startCall}
            disabled={status !== "off"}
            className="flex h-16 w-full items-center justify-center gap-2 rounded-full bg-marigold font-display text-lg font-bold transition-transform duration-100 active:scale-[0.98] disabled:opacity-60"
          >
            <MicIcon />
            {typing ? "Try voice again" : lines.length ? "Talk again" : "Start talking"}
          </button>
        )}
      </div>
    </main>
  );
}
