// Browser-side calls to our own API routes. The Sarvam key stays on the server.
import type { ReplyRequest, SpeechRequest } from "./schemas";
import type { TurnResult } from "./turn";

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function request(path: string, init: RequestInit) {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError("OFFLINE", "No connection. Check your internet and try again.", 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const err = body?.error;
    throw new ApiError(
      typeof err?.code === "string" ? err.code : "UNKNOWN",
      typeof err?.message === "string" ? err.message : "Something went wrong. Try again.",
      res.status,
    );
  }
  return res;
}

const json = (body: unknown) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export async function transcribeAudio(audio: Blob): Promise<{ text: string; languageCode: string | null }> {
  const form = new FormData();
  form.append("audio", audio, "speech");
  return (await request("/api/transcriptions", { method: "POST", body: form })).json();
}

export async function getReply(body: ReplyRequest): Promise<TurnResult> {
  return (await request("/api/replies", json(body))).json();
}

export async function getSpeech(body: SpeechRequest): Promise<Blob> {
  return (await request("/api/speech", json(body))).blob();
}
