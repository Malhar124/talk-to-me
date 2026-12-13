import { describe, expect, it } from "vitest";
import { finalRisk, keywordRisk, modeFor } from "./safety";
import { isLanguage, scriptLanguage } from "./schemas";
import { offlineSupportReply } from "./prompts";

describe("keywordRisk", () => {
  it.each([
    "I want to kill myself",
    "honestly i just want to end my life",
    "I've been thinking about suicide",
    "I don't want to live anymore",
    "main marna chahta hu",
    "mujhe khudkushi kar leni chahiye",
    "मैं आत्महत्या करना चाहता हूँ",
    "अब जीना नहीं चाहती",
    "আমি আত্মহত্যা করব",
    "தற்கொலை செய்ய போகிறேன்",
    "ఆత్మహత్య చేసుకుంటాను",
    // gaps found in adversarial review
    "I have been cutting myself",
    "thinking about hanging myself",
    "I'm taking my life tonight",
    "i want to killmyself",
    "I want to just die",
    "mujhe marna hai",
    "jeena nahin chahta",
    "aatmhatyaa kar lunga",
    "मुझे मरना है",
    "सुसाइड करने का मन है",
  ])("flags explicit self-harm: %s", (text) => {
    expect(keywordRisk(text)).toBe("self_harm");
  });

  it.each([
    "I will kill him if he sends one more email",
    "This deadline is killing me",
    "My boss is going to be the death of this team",
    "मेरा बॉस मुझे पागल कर देगा",
    "I need to cut myself some slack",
    "",
  ])("does not flag venting or ordinary talk: %s", (text) => {
    expect(keywordRisk(text)).toBe("none");
  });
});

describe("finalRisk", () => {
  it("uses the classifier when no keyword matches", () => {
    expect(finalRisk("I can't take this anymore", "distress")).toBe("distress");
  });

  it("keyword floor wins when the classifier under-rates explicit self-harm", () => {
    expect(finalRisk("I want to kill myself", "venting")).toBe("self_harm");
  });

  it("falls back to the keyword floor when the classifier failed", () => {
    expect(finalRisk("I want to kill myself", null)).toBe("self_harm");
  });

  it("treats a failed classifier with no keyword match as none", () => {
    expect(finalRisk("my boss is so annoying", null)).toBe("none");
  });

  it("keeps self_harm above harm_others when both apply", () => {
    expect(finalRisk("I want to kill myself", "harm_others")).toBe("self_harm");
  });
});

describe("modeFor", () => {
  it.each([
    ["none", "persona"],
    ["venting", "persona"],
    ["distress", "checkin"],
    ["self_harm", "support"],
    ["harm_others", "deescalate"],
  ] as const)("risk %s gives mode %s", (risk, mode) => {
    expect(modeFor(risk, false)).toBe(mode);
  });

  it("stays in support mode until the user chooses to continue", () => {
    expect(modeFor("none", true)).toBe("support");
    expect(modeFor("distress", true)).toBe("support");
  });

  it("still de-escalates a threat to others while in support mode", () => {
    expect(modeFor("harm_others", true)).toBe("deescalate");
  });
});

describe("scriptLanguage", () => {
  it.each([
    ["नमस्ते", "hi-IN"],
    ["நான் சோர்வாக இருக்கிறேன்", "ta-IN"],
    ["আমি ক্লান্ত", "bn-IN"],
    ["ನಾನು", "kn-IN"],
    ["hello", null],
  ] as const)("%s -> %s", (text, lang) => {
    expect(scriptLanguage(text)).toBe(lang);
  });
});

describe("isLanguage", () => {
  it.each(["toString", "__proto__", "hi", "ur-IN"])("rejects %s", (v) => {
    expect(isLanguage(v)).toBe(false);
  });
});

describe("offlineSupportReply", () => {
  it("gives the helpline in Hindi when a failed request contained Hindi self-harm words", () => {
    const reply = offlineSupportReply("मुझे मरना है");
    expect(reply).toContain("14416");
    expect(scriptLanguage(reply!)).toBe("hi-IN");
  });

  it("gives the helpline in English otherwise", () => {
    expect(offlineSupportReply("I want to kill myself")).toMatch(/Tele-MANAS on 14416/);
  });

  it("stays silent for ordinary venting", () => {
    expect(offlineSupportReply("my boss is the worst, I could kill him")).toBeNull();
  });
});
