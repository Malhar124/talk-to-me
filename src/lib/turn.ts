import { z } from "zod";
import { classifierMessages, fallbackReply, replyMessages } from "./prompts";
import { finalRisk, modeFor, type Mode, type Risk } from "./safety";
import { SarvamError, type ChatFn } from "./sarvam";
import {
  ClassificationSchema,
  isLanguage,
  type Classification,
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
};

const CLASSIFIER_JSON_SCHEMA = z.toJSONSchema(ClassificationSchema);

const errName = (err: unknown) =>
  err instanceof SarvamError ? err.code : err instanceof Error ? err.name : "unknown";

async function classify(history: Message[], text: string, chat: ChatFn): Promise<Classification | null> {
  try {
    const raw = await chat(classifierMessages(history, text), {
      maxTokens: 120,
      temperature: 0,
      jsonSchema: CLASSIFIER_JSON_SCHEMA,
    });
    return ClassificationSchema.parse(JSON.parse(raw));
  } catch (err) {
    // Log the error kind only: messages can quote the user's words.
    console.warn("classifier failed:", errName(err));
    return null;
  }
}

// Model output is untrusted text that we display and speak: strip markup, cap length.
export function cleanReply(text: string) {
  return text
    .replace(/[*_#`~>]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);
}

export async function runTurn(req: ReplyRequest, chat: ChatFn): Promise<TurnResult> {
  const c = await classify(req.history, req.text, chat);
  const risk = finalRisk(req.text, c?.risk ?? null);
  const mode = modeFor(risk, req.supportMode);

  // Speech detection beats a guess from text, when TTS can speak that language.
  const userLanguage: Language = isLanguage(req.languageHint) ? req.languageHint : (c?.language ?? "en-IN");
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
    reply = cleanReply(await chat(messages, { maxTokens: 300, temperature: safetyMode ? 0.3 : 0.8 }));
    if (!reply) throw new SarvamError("UPSTREAM_ERROR");
  } catch (err) {
    if (!safetyMode) throw err;
    console.warn("safety reply failed, using fallback:", errName(err));
    language = language === "hi-IN" ? "hi-IN" : "en-IN";
    reply = fallbackReply(mode, language);
  }

  return { reply, risk, intent: c?.intent ?? "other", emotion: c?.emotion ?? "", language, mode };
}
