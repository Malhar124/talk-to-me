import { afterEach, describe, expect, it, vi } from "vitest";
import { pickMimeType } from "./audio";
import { checkCode } from "./client";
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

describe("checkCode", () => {
  const reply = (status: number) => vi.fn(async () => Response.json({ error: { code: "X", message: "m" } }, { status }));
  afterEach(() => vi.unstubAllGlobals());

  it("accepts a code when the route gets past the gate (400 on the empty body)", async () => {
    vi.stubGlobal("fetch", reply(400));
    await expect(checkCode("good")).resolves.toBe(true);
  });

  it("rejects a code the gate refuses", async () => {
    vi.stubGlobal("fetch", reply(401));
    await expect(checkCode("bad")).resolves.toBe(false);
  });

  it("reports other failures instead of guessing", async () => {
    vi.stubGlobal("fetch", reply(429));
    await expect(checkCode("any")).rejects.toMatchObject({ status: 429, code: "X" });
  });

  it("maps a network failure to OFFLINE", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(checkCode("any")).rejects.toMatchObject({ code: "OFFLINE", status: 0 });
  });
});
