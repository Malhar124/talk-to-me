import { afterEach, describe, expect, it, vi } from "vitest";
import { pickMimeType } from "./audio";
import { getReply } from "./client";
import { PersonaSchema } from "./schemas";
import { parsePersonas } from "./storage";
import { TEMPLATES, newPersona } from "./templates";

describe("parsePersonas", () => {
  it("keeps valid personas and drops tampered ones", () => {
    const good = newPersona({ name: "Boss" });
    const bad = { ...newPersona({ name: "X" }), voice: "not-a-voice" };
    expect(parsePersonas(JSON.stringify([good, bad]))).toEqual([good]);
  });

  it.each([null, "", "not json", "{}", "42"])("returns an empty list for %s", (raw) => {
    expect(parsePersonas(raw)).toEqual([]);
  });
});

describe("templates", () => {
  it.each(TEMPLATES)("$label is a valid persona the server will accept", ({ fields }) => {
    expect(PersonaSchema.safeParse(newPersona(fields)).success).toBe(true);
  });

  it("gives each new persona its own id", () => {
    expect(newPersona().id).not.toBe(newPersona().id);
  });
});

describe("pickMimeType", () => {
  it("prefers webm opus where supported (Chrome, Android)", () => {
    expect(pickMimeType(() => true)).toBe("audio/webm;codecs=opus");
  });

  it("falls back to mp4 on iOS Safari", () => {
    expect(pickMimeType((t) => t === "audio/mp4")).toBe("audio/mp4");
  });

  it("returns undefined so the browser picks its default", () => {
    expect(pickMimeType(() => false)).toBeUndefined();
  });
});

describe("API client", () => {
  const persona = newPersona({ name: "Boss" });
  const body = { persona, history: [], text: "hi", supportMode: false };
  afterEach(() => vi.unstubAllGlobals());

  it("sends no access code header", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ reply: "ok" }));
    vi.stubGlobal("fetch", fetchMock);
    await getReply(body);
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has("x-access-code")).toBe(false);
  });

  it("passes on the server's error code and message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { code: "CREDITS_EXHAUSTED", message: "Out of credits." } }, { status: 503 })));
    await expect(getReply(body)).rejects.toMatchObject({ code: "CREDITS_EXHAUSTED", message: "Out of credits.", status: 503 });
  });

  it("maps a network failure to OFFLINE", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(getReply(body)).rejects.toMatchObject({ code: "OFFLINE", status: 0 });
  });
});
