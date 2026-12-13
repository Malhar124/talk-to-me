import { apiError, fromError, guard, readJson, tooLarge } from "@/lib/http";
import { chat } from "@/lib/sarvam";
import { ReplyRequestSchema } from "@/lib/schemas";
import { runTurn } from "@/lib/turn";

const MAX_BYTES = 64 * 1024;

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  if (tooLarge(req, MAX_BYTES)) return apiError(413, "TOO_LARGE", "Request is too large.");

  const read = await readJson(req, MAX_BYTES);
  if ("error" in read) return read.error;
  const parsed = ReplyRequestSchema.safeParse(read.body);
  if (!parsed.success) return apiError(400, "INVALID_INPUT", "Some fields are missing or too long.");

  try {
    return Response.json(await runTurn(parsed.data, chat));
  } catch (err) {
    return fromError(err);
  }
}
