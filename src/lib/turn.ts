import { z } from "zod";
import { classifierMessages, fallbackReply, replyMessages } from "./prompts";
import { RISKS, finalRisk, modeFor, type Mode, type Risk } from "./safety";
import { SarvamError, type ChatFn } from "./sarvam";
import {
  ClassificationSchema,
  INTENTS,
  isLanguage,
  scriptLanguage,
  type Language,
  type Message,
  type ReplyRequest,
} from "./schemas";

export type TurnResult = {
  reply: string;
  risk: Risk;
  intent: string;
  emotion: string;
  language: Language;
  mode: Mode;
  /** false when the model classifier failed and only the keyword floor ran */
  safetyChecked: boolean;
};

// Sent as response_format. Drop the $schema key: the API wants the schema object only.
const CLASSIFIER_JSON_SCHEMA: Record<string, unknown> = { ...z.toJSONSchema(ClassificationSchema) };
delete CLASSIFIER_JSON_SCHEMA.$schema;

type Classified = { risk: Risk; intent: string; emotion: string; language: Language | null };

// Model output is untrusted. Read each field on its own, so one bad field (a long emotion,
// a short language code) cannot throw away a valid risk. No valid risk means no signal.
export function parseClassification(raw: string): Classified | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!RISKS.includes(obj.risk as Risk)) return null;
  return {
    risk: obj.risk as Risk,
    intent: INTENTS.includes(obj.intent as (typeof INTENTS)[number]) ? (obj.intent as string) : "other",
    emotion: typeof obj.emotion === "string" ? obj.emotion.slice(0, 30) : "",
    language: isLanguage(obj.language) ? obj.language : null,
  };
}

const errName = (err: unknown) =>
  err instanceof SarvamError ? err.code : err instanceof Error ? err.name : "unknown";

async function classify(history: Message[], text: string, chat: ChatFn): Promise<Classified | null> {
  try {
    const raw = await chat(classifierMessages(history, text), {
      maxTokens: 120,
      temperature: 0,
      jsonSchema: CLASSIFIER_JSON_SCHEMA,
      timeoutMs: 8_000, // a hung classifier must not delay the keyword floor for long
    });
    const parsed = parseClassification(raw);
    if (!parsed) console.warn("classifier failed: unparseable output");
    return parsed;
  } catch (err) {
    // Log the error kind only: messages can quote the user's words.
    console.warn("classifier failed:", errName(err));
    return null;
  }
}

// Model output is untrusted text that we display and speak: strip markup, cap length.
// Array.from splits by code point, so the cap never cuts a character in half.
export function cleanReply(text: string) {
  const flat = text
    .replace(/[*_#`~>]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(flat).slice(0, 600).join("");
}

export async function runTurn(req: ReplyRequest, chat: ChatFn): Promise<TurnResult> {
  const c = await classify(req.history, req.text, chat);
  const risk = finalRisk(req.text, c?.risk ?? null);
  const mode = modeFor(risk, req.supportMode);

  // Speech detection beats a model guess, which beats the script of the text.
  const userLanguage: Language =
    (isLanguage(req.languageHint) ? req.languageHint : null) ?? c?.language ?? scriptLanguage(req.text) ?? "en-IN";
  // Safety replies use the user's language; the persona may have a fixed one.
  const safetyMode = mode === "support" || mode === "deescalate";
  let language = safetyMode || req.persona.language === "auto" ? userLanguage : req.persona.language;

  const messages = replyMessages({
    mode,
    persona: req.persona,
    history: req.history,
    text: req.text,
    language,
    intent: c?.intent ?? "other",
    emotion: c?.emotion ?? "",
  });

  let reply: string;
  try {
    // Indic scripts use more tokens per word: give safety replies room to reach the helpline.
    reply = cleanReply(await chat(messages, { maxTokens: safetyMode ? 500 : 300, temperature: safetyMode ? 0.3 : 0.8 }));
    if (!reply) throw new SarvamError("UPSTREAM_ERROR");
  } catch (err) {
    if (!safetyMode) throw err;
    console.warn("safety reply failed, using fallback:", errName(err));
    // shortcut: fixed fallback text exists in Hindi and English only; add reviewed translations.
    language = language === "hi-IN" ? "hi-IN" : "en-IN";
    reply = fallbackReply(mode, language);
  }

  return {
    reply,
    risk,
    intent: c?.intent ?? "other",
    emotion: c?.emotion ?? "",
    language,
    mode,
    safetyChecked: c !== null,
  };
}
