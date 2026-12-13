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

async function request(path: string, init: RequestInit, code: string) {
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers: { ...init.headers, "x-access-code": code } });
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

// Checks a tester code without a paid model call: the route checks the code before it reads
// the body, so an empty body gives 400 for a good code and 401 for a bad one.
export async function checkCode(code: string): Promise<boolean> {
  try {
    await request("/api/replies", json({}), code);
    return true;
  } catch (err) {
    if (err instanceof ApiError && err.status === 400) return true;
    if (err instanceof ApiError && err.status === 401) return false;
    throw err;
  }
}

export async function transcribeAudio(audio: Blob, code: string): Promise<{ text: string; languageCode: string | null }> {
  const form = new FormData();
  form.append("audio", audio, "speech");
  return (await request("/api/transcriptions", { method: "POST", body: form }, code)).json();
}

export async function getReply(body: ReplyRequest, code: string): Promise<TurnResult> {
  return (await request("/api/replies", json(body), code)).json();
}

export async function getSpeech(body: SpeechRequest, code: string): Promise<Blob> {
  return (await request("/api/speech", json(body), code)).blob();
}
