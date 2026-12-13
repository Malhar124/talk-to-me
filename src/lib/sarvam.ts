// Thin Sarvam REST client. Server only: it reads SARVAM_API_KEY.
// Endpoints and fields verified 2026-12-13 against https://docs.sarvam.ai/api-reference/llms.txt
import { z } from "zod";
import type { Language, Voice } from "./schemas";

const BASE = "https://api.sarvam.ai";
const TIMEOUT_MS = 25_000;

export type SarvamErrorCode = "CREDITS_EXHAUSTED" | "RATE_LIMITED" | "UPSTREAM_ERROR" | "CONFIG_ERROR";

export class SarvamError extends Error {
  constructor(
    public code: SarvamErrorCode,
    public status?: number,
  ) {
    super(`Sarvam ${code}${status ? ` (${status})` : ""}`);
  }
}

async function call(path: string, init: RequestInit, timeoutMs = TIMEOUT_MS): Promise<unknown> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new SarvamError("CONFIG_ERROR");
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: { ...init.headers, "api-subscription-key": key },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new SarvamError("UPSTREAM_ERROR");
  }
  // 402 = insufficient_quota_error, 429 = rate limit (docs: pricing#rate-limits).
  if (res.status === 402) throw new SarvamError("CREDITS_EXHAUSTED", 402);
  if (res.status === 429) throw new SarvamError("RATE_LIMITED", 429);
  if (!res.ok) {
    // Sarvam's error code and message say why (bad audio format, bad field). They describe the
    // request, not what the user said, so they are safe to log.
    const body = await res.json().catch(() => null);
    console.warn("sarvam error:", path, res.status, body?.error?.code ?? "", String(body?.error?.message ?? "").slice(0, 300));
    throw new SarvamError("UPSTREAM_ERROR", res.status);
  }
  return res.json();
}

// language_code is missing, not null, when Sarvam hears no speech.
const SttResponse = z.object({ transcript: z.string(), language_code: z.string().nullish() });

// POST /speech-to-text, model saaras:v4 auto-detects the language. REST limit: 30 s of audio.
export async function transcribe(audio: Blob, filename: string) {
  const form = new FormData();
  // Sarvam matches the type exactly and rejects "audio/webm;codecs=opus", which Chrome records.
  // Send the bare type ("audio/webm"), which it accepts.
  form.append("file", new Blob([audio], { type: audio.type.split(";")[0].trim() }), filename);
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  form.append("language_code", "unknown");
  const raw = await call("/speech-to-text", { method: "POST", body: form });
  const parsed = SttResponse.safeParse(raw);
  if (!parsed.success) {
    // Field names and types only: the values can contain what the user said.
    const shape = raw && typeof raw === "object" ? Object.entries(raw).map(([k, v]) => `${k}:${v === null ? "null" : typeof v}`) : [typeof raw];
    console.warn("sarvam stt: unexpected response shape", shape.join(", "));
    throw new SarvamError("UPSTREAM_ERROR");
  }
  return { text: parsed.data.transcript.trim(), languageCode: parsed.data.language_code ?? null };
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type ChatOptions = {
  maxTokens: number;
  temperature: number;
  jsonSchema?: Record<string, unknown>;
  timeoutMs?: number;
};
export type ChatFn = (messages: ChatMessage[], opts: ChatOptions) => Promise<string>;

const ChatResponse = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
});

// POST /v2/chat/completions. sarvam-105b-conversations: tuned for voice, reasoning always off.
export const chat: ChatFn = async (messages, opts) => {
  const body = {
    model: "sarvam-105b-conversations",
    messages,
    max_tokens: opts.maxTokens,
    temperature: opts.temperature,
    ...(opts.jsonSchema && {
      response_format: { type: "json_schema", json_schema: { name: "result", schema: opts.jsonSchema, strict: true } },
    }),
  };
  const raw = await call("/v2/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, opts.timeoutMs);
  const content = ChatResponse.safeParse(raw).data?.choices[0].message.content;
  if (!content) throw new SarvamError("UPSTREAM_ERROR");
  return content;
};

const TtsResponse = z.object({ audios: z.array(z.string()).min(1) });

// POST /text-to-speech, model bulbul:v3. Returns MP3 bytes.
export async function speak(input: { text: string; language: Language; voice: Voice; pace: number; pitch: number }) {
  const raw = await call("/text-to-speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: input.text,
      language_code: input.language,
      speaker: input.voice,
      pace: input.pace,
      pitch: input.pitch,
      model: "bulbul:v3",
      output_audio_codec: "mp3",
    }),
  });
  const parsed = TtsResponse.safeParse(raw);
  if (!parsed.success) throw new SarvamError("UPSTREAM_ERROR");
  // Decode each chunk on its own; MP3 frames concatenate cleanly.
  return Buffer.concat(parsed.data.audios.map((a) => Buffer.from(a, "base64")));
}
