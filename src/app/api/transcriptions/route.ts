import { apiError, fromError, guard, tooLarge } from "@/lib/http";
import { transcribe } from "@/lib/sarvam";

const MAX_BYTES = 2 * 1024 * 1024; // 30 s of compressed speech is well under this

// MediaRecorder types: Chrome/Android give webm, iOS Safari gives mp4. All accepted by Saaras v4.
const EXTENSIONS: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/aac": "aac",
  "audio/x-m4a": "m4a",
};

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  if (tooLarge(req, MAX_BYTES + 64 * 1024)) return apiError(413, "TOO_LARGE", "Recording is too long.");

  let audio: FormDataEntryValue | null;
  try {
    audio = (await req.formData()).get("audio");
  } catch {
    return apiError(400, "INVALID_INPUT", "Expected a form with an audio file.");
  }
  if (!(audio instanceof Blob)) return apiError(400, "INVALID_INPUT", "Expected a form with an audio file.");
  if (audio.size > MAX_BYTES) return apiError(413, "TOO_LARGE", "Recording is too long.");
  const ext = EXTENSIONS[audio.type.split(";")[0].trim()];
  if (!ext) return apiError(400, "INVALID_INPUT", "Unsupported audio format.");

  try {
    return Response.json(await transcribe(audio, `audio.${ext}`));
  } catch (err) {
    return fromError(err);
  }
}
