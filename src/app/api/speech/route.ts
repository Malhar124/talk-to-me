import { apiError, fromError, guard, tooLarge } from "@/lib/http";
import { speak } from "@/lib/sarvam";
import { SpeechRequestSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  if (tooLarge(req, 16 * 1024)) return apiError(413, "TOO_LARGE", "Request is too large.");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "INVALID_INPUT", "Body must be JSON.");
  }
  const parsed = SpeechRequestSchema.safeParse(body);
  if (!parsed.success) return apiError(400, "INVALID_INPUT", "Some fields are missing or invalid.");

  try {
    const mp3 = await speak(parsed.data);
    return new Response(new Uint8Array(mp3), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return fromError(err);
  }
}
