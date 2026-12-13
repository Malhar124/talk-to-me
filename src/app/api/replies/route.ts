import { apiError, fromError, guard, tooLarge } from "@/lib/http";
import { chat } from "@/lib/sarvam";
import { ReplyRequestSchema } from "@/lib/schemas";
import { runTurn } from "@/lib/turn";

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  if (tooLarge(req, 64 * 1024)) return apiError(413, "TOO_LARGE", "Request is too large.");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "INVALID_INPUT", "Body must be JSON.");
  }
  const parsed = ReplyRequestSchema.safeParse(body);
  if (!parsed.success) return apiError(400, "INVALID_INPUT", "Some fields are missing or too long.");

  try {
    return Response.json(await runTurn(parsed.data, chat));
  } catch (err) {
    return fromError(err);
  }
}
