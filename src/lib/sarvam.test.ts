import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { transcribe } from "./sarvam";

describe("transcribe", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "test-key";
  });
  afterEach(() => vi.unstubAllGlobals());

  // Sarvam matches the file type exactly: "audio/webm;codecs=opus" (what Chrome records)
  // is rejected with 400, while "audio/webm" is accepted. Seen live on 2026-12-13.
  it.each([
    ["audio/webm;codecs=opus", "audio/webm"],
    ["audio/mp4;codecs=mp4a.40.2", "audio/mp4"],
    ["audio/mpeg", "audio/mpeg"],
  ])("uploads %s as %s", async (recorded, sent) => {
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ transcript: "hi", language_code: "en-IN" }));
    vi.stubGlobal("fetch", fetchMock);
    await transcribe(new Blob([new Uint8Array(8)], { type: recorded }), "audio.x");
    const file = (fetchMock.mock.calls[0][1]?.body as FormData).get("file") as File;
    expect(file.type).toBe(sent);
  });

  // When it hears no speech, Sarvam leaves out language_code entirely (seen live 2026-12-13).
  // The call loop treats empty text as noise and keeps listening, so this must not fail.
  it("returns empty text when Sarvam hears no speech and sends no language", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ request_id: "r1", transcript: "" })));
    const result = await transcribe(new Blob([new Uint8Array(8)], { type: "audio/webm" }), "audio.webm");
    expect(result).toEqual({ text: "", languageCode: null });
  });
});
