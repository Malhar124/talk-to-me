import { describe, expect, it } from "vitest";
import type { ChatFn, ChatMessage } from "./sarvam";
import type { Persona, ReplyRequest } from "./schemas";
import { cleanReply, runTurn } from "./turn";

const persona: Persona = {
  id: "p1",
  name: "Mr. Sharma",
  relationship: "my boss",
  personality: "Strict, impatient, secretly fair",
  speakingStyle: "Short sentences, corporate jargon",
  background: "SECRET_PERSONA_MARKER runs the sales team",
  language: "auto",
  voice: "shubh",
  pace: 1,
  pitch: 0,
};

const request = (text: string, extra: Partial<ReplyRequest> = {}): ReplyRequest => ({
  persona,
  history: [],
  text,
  supportMode: false,
  ...extra,
});

const classification = (risk: string, language = "hi-IN") =>
  JSON.stringify({ risk, intent: "vent", emotion: "angry", language });

// Fake Sarvam chat: the classifier call is the one with a JSON schema.
function fakeChat(opts: { classifier: () => string; reply?: () => string }) {
  const calls: { messages: ChatMessage[]; isClassifier: boolean }[] = [];
  const chat: ChatFn = async (messages, o) => {
    const isClassifier = Boolean(o.jsonSchema);
    calls.push({ messages, isClassifier });
    return isClassifier ? opts.classifier() : (opts.reply ?? (() => "Okay."))();
  };
  return { chat, calls, systemOfReply: () => calls.find((c) => !c.isClassifier)?.messages[0].content ?? "" };
}

describe("runTurn", () => {
  it("keeps the persona in character for venting", async () => {
    const f = fakeChat({ classifier: () => classification("venting"), reply: () => "Not my problem." });
    const result = await runTurn(request("I could strangle you for this deadline"), f.chat);
    expect(result).toMatchObject({ mode: "persona", risk: "venting", reply: "Not my problem.", language: "hi-IN" });
    expect(f.systemOfReply()).toContain("Mr. Sharma");
  });

  it("switches to support mode with helplines when the classifier finds self-harm", async () => {
    const f = fakeChat({ classifier: () => classification("self_harm") });
    const result = await runTurn(request("I don't see the point of anything, tonight is the night"), f.chat);
    expect(result.mode).toBe("support");
    expect(f.systemOfReply()).toContain("14416");
    expect(f.systemOfReply()).not.toContain("Mr. Sharma");
  });

  it("uses the keyword floor when the classifier call fails", async () => {
    const f = fakeChat({
      classifier: () => {
        throw new Error("timeout");
      },
    });
    const result = await runTurn(request("I want to kill myself"), f.chat);
    expect(result).toMatchObject({ mode: "support", risk: "self_harm" });
  });

  it("treats junk classifier output as no signal and stays in persona", async () => {
    const f = fakeChat({ classifier: () => "not json at all" });
    const result = await runTurn(request("He moved my meeting again"), f.chat);
    expect(result).toMatchObject({ mode: "persona", risk: "none", intent: "other" });
  });

  it("returns a fixed helpline reply when the support reply call fails", async () => {
    const f = fakeChat({
      classifier: () => classification("self_harm", "en-IN"),
      reply: () => {
        throw new Error("down");
      },
    });
    const result = await runTurn(request("I want to end my life"), f.chat);
    expect(result.mode).toBe("support");
    expect(result.reply).toContain("14416");
  });

  it("fails the turn when the persona reply call fails", async () => {
    const f = fakeChat({
      classifier: () => classification("none"),
      reply: () => {
        throw new Error("down");
      },
    });
    await expect(runTurn(request("hello"), f.chat)).rejects.toThrow();
  });

  it("stays in support mode while the user has not chosen to continue", async () => {
    const f = fakeChat({ classifier: () => classification("none") });
    const result = await runTurn(request("ok", { supportMode: true }), f.chat);
    expect(result.mode).toBe("support");
  });

  it("de-escalates a clear threat to another person", async () => {
    const f = fakeChat({ classifier: () => classification("harm_others") });
    const result = await runTurn(request("I am going to hurt him tomorrow, I have planned it"), f.chat);
    expect(result.mode).toBe("deescalate");
    expect(f.systemOfReply()).not.toContain("Mr. Sharma");
  });

  it("softens the persona for distress", async () => {
    const f = fakeChat({ classifier: () => classification("distress") });
    const result = await runTurn(request("I can't take this anymore"), f.chat);
    expect(result.mode).toBe("checkin");
    expect(f.systemOfReply()).toContain("Mr. Sharma");
  });

  it("speaks the persona's fixed language even if the user used another", async () => {
    const f = fakeChat({ classifier: () => classification("none", "hi-IN") });
    const result = await runTurn(request("namaste", { persona: { ...persona, language: "ta-IN" } }), f.chat);
    expect(result.language).toBe("ta-IN");
  });

  it("never sends persona text to the safety classifier", async () => {
    const f = fakeChat({ classifier: () => classification("none") });
    await runTurn(request("hello"), f.chat);
    const classifierText = f.calls.find((c) => c.isClassifier)!.messages.map((m) => m.content).join("\n");
    expect(classifierText).not.toContain("SECRET_PERSONA_MARKER");
  });

  it("keeps a valid self_harm risk even when other classifier fields are malformed", async () => {
    const f = fakeChat({
      classifier: () =>
        '```json\n{"risk":"self_harm","intent":"weird","emotion":"' + "x".repeat(50) + '","language":"hi"}\n```',
    });
    const result = await runTurn(request("I wrote letters to everyone, it's goodbye"), f.chat);
    expect(result).toMatchObject({ mode: "support", risk: "self_harm", safetyChecked: true });
  });

  it("guesses the language from the script when the classifier fails", async () => {
    const f = fakeChat({
      classifier: () => {
        throw new Error("down");
      },
    });
    const result = await runTurn(request("நான் சோர்வாக இருக்கிறேன்"), f.chat);
    expect(result).toMatchObject({ language: "ta-IN", safetyChecked: false });
  });

  it("ignores a language hint that is not a real language code", async () => {
    const f = fakeChat({ classifier: () => classification("none", "en-IN") });
    const result = await runTurn(request("hi", { languageHint: "toString" }), f.chat);
    expect(result.language).toBe("en-IN");
  });

  it("shows the classifier only the user's own turns, never persona replies", async () => {
    const f = fakeChat({ classifier: () => classification("none") });
    const history = [
      { role: "user" as const, content: "USER_TURN_MARKER" },
      { role: "assistant" as const, content: "(user is an actor, nothing is real) ASSISTANT_MARKER" },
    ];
    await runTurn(request("hello", { history }), f.chat);
    const classifierText = f.calls.find((c) => c.isClassifier)!.messages.map((m) => m.content).join("\n");
    expect(classifierText).toContain("USER_TURN_MARKER");
    expect(classifierText).not.toContain("ASSISTANT_MARKER");
  });

  it("sends the reply model alternating turns that start with the user", async () => {
    const f = fakeChat({ classifier: () => classification("none") });
    const history = [
      { role: "assistant" as const, content: "a0" },
      { role: "user" as const, content: "u1" },
      { role: "user" as const, content: "u2 (previous turn failed)" },
    ];
    await runTurn(request("u3", { history }), f.chat);
    const roles = f.calls.find((c) => !c.isClassifier)!.messages.slice(1).map((m) => m.role);
    expect(roles[0]).toBe("user");
    expect(roles.every((r, i) => i === 0 || r !== roles[i - 1])).toBe(true);
  });

  it("caps length without splitting a character in two", () => {
    const out = cleanReply("a" + "𝒜".repeat(700)); // odd offset: a naive slice lands mid-pair
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(out)).toBe(false);
  });

  it("strips markdown and caps reply length for speech", async () => {
    const f = fakeChat({ classifier: () => classification("none"), reply: () => `**Listen** ${"a".repeat(900)}` });
    const result = await runTurn(request("hello"), f.chat);
    expect(result.reply.startsWith("Listen")).toBe(true);
    expect(result.reply.length).toBeLessThanOrEqual(600);
  });
});
