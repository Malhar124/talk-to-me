import { beforeEach, describe, expect, it, vi } from "vitest";
import { SarvamError } from "@/lib/sarvam";

vi.mock("@/lib/sarvam", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/sarvam")>();
  return { ...real, chat: vi.fn(), transcribe: vi.fn(), speak: vi.fn() };
});

const sarvam = await import("@/lib/sarvam");
const replies = await import("./replies/route");
const transcriptions = await import("./transcriptions/route");
const speech = await import("./speech/route");

const CODE = "test-code-123";
let ip = 0;

function post(path: string, body: BodyInit, headers: Record<string, string> = {}) {
  ip += 1; // fresh IP per request so the rate limit does not leak between tests
  return new Request(`http://localhost${path}`, {
    method: "POST",
    body,
    headers: { "x-access-code": CODE, "x-forwarded-for": `10.0.0.${ip}`, ...headers },
  });
}

const persona = {
  id: "p1",
  name: "Boss",
  relationship: "my boss",
  personality: "",
  speakingStyle: "",
  background: "",
  language: "auto",
  voice: "shubh",
  pace: 1,
  pitch: 0,
};
const replyBody = JSON.stringify({ persona, history: [], text: "hello", supportMode: false });

beforeEach(() => {
  vi.mocked(sarvam.chat).mockReset();
  process.env.TESTER_ACCESS_CODE = CODE;
});

describe("access gate", () => {
  it("rejects a missing access code", async () => {
    const res = await replies.POST(post("/api/replies", replyBody, { "x-access-code": "" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: "UNAUTHORIZED", message: expect.any(String) } });
  });

  it("rejects a wrong access code", async () => {
    const res = await replies.POST(post("/api/replies", replyBody, { "x-access-code": "nope" }));
    expect(res.status).toBe(401);
  });

  it("fails closed when the server has no access code configured", async () => {
    delete process.env.TESTER_ACCESS_CODE;
    const res = await replies.POST(post("/api/replies", replyBody));
    expect(res.status).toBe(500);
  });

  it("rate limits one IP after 40 requests a minute", async () => {
    const make = () =>
      new Request("http://localhost/api/replies", {
        method: "POST",
        body: "{}",
        headers: { "x-access-code": CODE, "x-forwarded-for": "10.9.9.9" },
      });
    for (let i = 0; i < 40; i++) await replies.POST(make());
    const res = await replies.POST(make());
    expect(res.status).toBe(429);
  });
});

describe("POST /api/replies", () => {
  it("rejects an invalid body", async () => {
    const res = await replies.POST(post("/api/replies", JSON.stringify({ text: "" })));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_INPUT");
  });

  it("caps a streamed body that has no Content-Length", async () => {
    const big = new TextEncoder().encode(JSON.stringify({ text: "x".repeat(70 * 1024) }));
    const stream = new ReadableStream({
      start(c) {
        c.enqueue(big);
        c.close();
      },
    });
    const req = new Request("http://localhost/api/replies", {
      method: "POST",
      body: stream,
      headers: { "x-access-code": CODE, "x-forwarded-for": "10.7.7.7" },
      duplex: "half",
    } as RequestInit);
    const res = await replies.POST(req);
    expect(res.status).toBe(413);
  });

  it("rejects malformed JSON", async () => {
    const res = await replies.POST(post("/api/replies", "{oops"));
    expect(res.status).toBe(400);
  });

  it("returns the turn result", async () => {
    vi.mocked(sarvam.chat).mockImplementation(async (_m, o) =>
      o.jsonSchema ? JSON.stringify({ risk: "none", intent: "banter", emotion: "calm", language: "en-IN" }) : "Hi there.",
    );
    const res = await replies.POST(post("/api/replies", replyBody));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ reply: "Hi there.", mode: "persona", language: "en-IN" });
  });

  it("reports exhausted credits with a clear code", async () => {
    vi.mocked(sarvam.chat).mockRejectedValue(new SarvamError("CREDITS_EXHAUSTED", 402));
    const res = await replies.POST(post("/api/replies", replyBody));
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("CREDITS_EXHAUSTED");
  });
});

describe("POST /api/transcriptions", () => {
  it("rejects a request without audio", async () => {
    const res = await transcriptions.POST(post("/api/transcriptions", new FormData()));
    expect(res.status).toBe(400);
  });

  it("rejects a file that is not audio", async () => {
    const form = new FormData();
    form.append("audio", new Blob(["x"], { type: "text/html" }), "a.html");
    const res = await transcriptions.POST(post("/api/transcriptions", form));
    expect(res.status).toBe(400);
  });

  it("rejects audio over 2 MB", async () => {
    const form = new FormData();
    form.append("audio", new Blob([new Uint8Array(2 * 1024 * 1024 + 1)], { type: "audio/webm" }), "a.webm");
    const res = await transcriptions.POST(post("/api/transcriptions", form));
    expect(res.status).toBe(413);
  });

  it("returns the transcript for iOS mp4 audio", async () => {
    vi.mocked(sarvam.transcribe).mockResolvedValue({ text: "नमस्ते", languageCode: "hi-IN" });
    const form = new FormData();
    form.append("audio", new Blob([new Uint8Array(10)], { type: "audio/mp4" }), "a.mp4");
    const res = await transcriptions.POST(post("/api/transcriptions", form));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ text: "नमस्ते", languageCode: "hi-IN" });
    expect(vi.mocked(sarvam.transcribe).mock.calls[0][1]).toBe("audio.mp4");
  });
});

describe("POST /api/speech", () => {
  it("returns mp3 audio", async () => {
    vi.mocked(sarvam.speak).mockResolvedValue(Buffer.from([1, 2, 3]));
    const body = JSON.stringify({ text: "Hello", language: "en-IN", voice: "ritu", pace: 1, pitch: 0 });
    const res = await speech.POST(post("/api/speech", body));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/mpeg");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("rejects an unknown voice", async () => {
    const body = JSON.stringify({ text: "Hello", language: "en-IN", voice: "hacker", pace: 1, pitch: 0 });
    const res = await speech.POST(post("/api/speech", body));
    expect(res.status).toBe(400);
  });
});
