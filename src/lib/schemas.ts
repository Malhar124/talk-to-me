import { z } from "zod";
import { RISKS } from "./safety";

// Languages Sarvam TTS can speak (bulbul:v3). Speech input accepts more; replies use one of these.
export const LANGUAGES = {
  "en-IN": "English",
  "hi-IN": "Hindi",
  "bn-IN": "Bengali",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "mr-IN": "Marathi",
  "gu-IN": "Gujarati",
  "pa-IN": "Punjabi",
  "od-IN": "Odia",
} as const;
export type Language = keyof typeof LANGUAGES;
const LANGUAGE_CODES = Object.keys(LANGUAGES) as [Language, ...Language[]];
export const isLanguage = (v: unknown): v is Language => typeof v === "string" && Object.hasOwn(LANGUAGES, v);

// Fallback when no model told us the language: the Unicode block of the first Indic letter.
// Devanagari maps to Hindi (Marathi shares the script).
const SCRIPTS: [RegExp, Language][] = [
  [/[ऀ-ॿ]/, "hi-IN"],
  [/[ঀ-৿]/, "bn-IN"],
  [/[਀-੿]/, "pa-IN"],
  [/[઀-૿]/, "gu-IN"],
  [/[଀-୿]/, "od-IN"],
  [/[஀-௿]/, "ta-IN"],
  [/[ఀ-౿]/, "te-IN"],
  [/[ಀ-೿]/, "kn-IN"],
  [/[ഀ-ൿ]/, "ml-IN"],
];
export function scriptLanguage(text: string): Language | null {
  return SCRIPTS.find(([re]) => re.test(text))?.[1] ?? null;
}

// bulbul:v3 speakers (docs.sarvam.ai/api-reference/text-to-speech/convert). A curated subset.
export const VOICES = {
  shubh: "Shubh (male)",
  aditya: "Aditya (male)",
  rahul: "Rahul (male)",
  rohan: "Rohan (male)",
  kabir: "Kabir (male)",
  anand: "Anand (male)",
  ritu: "Ritu (female)",
  priya: "Priya (female)",
  neha: "Neha (female)",
  pooja: "Pooja (female)",
  kavya: "Kavya (female)",
  shreya: "Shreya (female)",
} as const;
export type Voice = keyof typeof VOICES;
const VOICE_IDS = Object.keys(VOICES) as [Voice, ...Voice[]];

export const PersonaSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(40),
  relationship: z.string().trim().max(60),
  personality: z.string().trim().max(600),
  speakingStyle: z.string().trim().max(400),
  background: z.string().trim().max(1000),
  language: z.union([z.literal("auto"), z.enum(LANGUAGE_CODES)]),
  voice: z.enum(VOICE_IDS),
  pace: z.number().min(0.5).max(2),
  pitch: z.number().min(-0.5).max(0.5),
});
export type Persona = z.infer<typeof PersonaSchema>;

export const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(1000),
});
export type Message = z.infer<typeof MessageSchema>;

export const ReplyRequestSchema = z.object({
  persona: PersonaSchema,
  history: z.array(MessageSchema).max(20),
  text: z.string().trim().min(1).max(1000),
  // STT may detect a language TTS cannot speak (e.g. ur-IN), so this is a free code.
  languageHint: z.string().max(10).optional(),
  supportMode: z.boolean(),
});
export type ReplyRequest = z.infer<typeof ReplyRequestSchema>;

export const SpeechRequestSchema = z.object({
  text: z.string().trim().min(1).max(600),
  language: z.enum(LANGUAGE_CODES),
  voice: z.enum(VOICE_IDS),
  pace: z.number().min(0.5).max(2),
  pitch: z.number().min(-0.5).max(0.5),
});
export type SpeechRequest = z.infer<typeof SpeechRequestSchema>;

export const INTENTS = ["vent", "seek_advice", "practice_conversation", "seek_comfort", "banter", "other"] as const;

// Model output is untrusted: parse it with this before use.
export const ClassificationSchema = z.object({
  risk: z.enum(RISKS),
  intent: z.enum(INTENTS),
  emotion: z.string().max(30),
  language: z.enum(LANGUAGE_CODES),
});
export type Classification = z.infer<typeof ClassificationSchema>;
