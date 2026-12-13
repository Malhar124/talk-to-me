import { createHash, timingSafeEqual } from "node:crypto";
import { SarvamError } from "./sarvam";

// One error shape for every route: { error: { code, message } }.
export function apiError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

const sha = (s: string) => createHash("sha256").update(s).digest();

// shortcut: in-memory, per server instance, keyed on the platform-set x-forwarded-for.
// Spend is capped anyway by prepaid Sarvam credits. Move to a shared store before a wider launch.
const hits = new Map<string, { count: number; resetAt: number }>();
const LIMIT = 40;
const WINDOW_MS = 60_000;
const MAX_TRACKED = 10_000;

function rateLimited(ip: string, now = Date.now()) {
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (hits.size >= MAX_TRACKED) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      if (hits.size >= MAX_TRACKED) return true; // flooded with fresh IPs: fail closed, never reset
    }
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > LIMIT;
}

// Returns an error Response to send, or null when the request may proceed.
export function guard(req: Request): Response | null {
  const expected = process.env.TESTER_ACCESS_CODE;
  if (!expected) return apiError(500, "CONFIG_ERROR", "Server is not configured.");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return apiError(429, "RATE_LIMITED", "Too many requests. Wait a minute and try again.");

  // Hash both sides so lengths match and the compare runs in constant time.
  const given = req.headers.get("x-access-code") ?? "";
  if (!timingSafeEqual(sha(given), sha(expected))) {
    return apiError(401, "UNAUTHORIZED", "Wrong or missing tester code.");
  }
  return null;
}

// Fast reject from the header. Bodies without a usable header are capped while reading.
export function tooLarge(req: Request, maxBytes: number) {
  const length = Number(req.headers.get("content-length") ?? 0);
  return !Number.isFinite(length) || length > maxBytes;
}

// Reads a JSON body but stops at maxBytes, whatever Content-Length claims.
export async function readJson(req: Request, maxBytes: number): Promise<{ body: unknown } | { error: Response }> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { error: apiError(413, "TOO_LARGE", "Request is too large.") };
    }
    chunks.push(value);
  }
  try {
    return { body: JSON.parse(new TextDecoder().decode(Buffer.concat(chunks))) };
  } catch {
    return { error: apiError(400, "INVALID_INPUT", "Body must be JSON.") };
  }
}

export function fromError(err: unknown) {
  if (err instanceof SarvamError) {
    switch (err.code) {
      case "CREDITS_EXHAUSTED":
        return apiError(503, err.code, "The voice service is out of credits. Tell the app owner.");
      case "RATE_LIMITED":
        return apiError(429, err.code, "The voice service is busy. Try again in a moment.");
      case "CONFIG_ERROR":
        return apiError(500, err.code, "Server is not configured.");
      default:
        return apiError(502, err.code, "The voice service did not answer. Try again.");
    }
  }
  console.error("unexpected error:", err instanceof Error ? err.name : "unknown");
  return apiError(500, "INTERNAL", "Something went wrong. Try again.");
}
