// Risk ladder from SPEC.md. Order = severity, lowest first.
// self_harm ranks above harm_others: the user's own safety comes first.
export const RISKS = ["none", "venting", "distress", "harm_others", "self_harm"] as const;
export type Risk = (typeof RISKS)[number];
export type Mode = "persona" | "checkin" | "support" | "deescalate";

// Keyword floor: explicit self-harm phrases only. It catches what the model classifier
// misses or cannot judge because it failed. Venting idioms ("killing me", "kill him") stay out
// on purpose; the classifier handles those.
// shortcut: non-Hindi scripts cover only the word for "suicide"; the classifier covers
// other phrasings. Add phrases per language after native-speaker review.
const LATIN = [
  /\bkill(?:ing)?\s*my\s*self\b/,
  /\bsuicid(?:e|al)\b/,
  /\bend(?:ing)?\s+(?:my\s+(?:own\s+)?life|it\s+all)\b/,
  /\b(?:wants?\s+to|wanna)\s+(?:just\s+)?die\b/,
  /\b(?:don'?t|do\s+not)\s+want\s+to\s+(?:live|be\s+alive)\b/,
  /\bno\s+reason\s+to\s+live\b/,
  /\bbetter\s+off\s+dead\b/,
  /\btak(?:e|ing)\s+my\s+(?:own\s+)?life\b/,
  /\b(?:hurt(?:ing)?|harm(?:ing)?|cut(?:ting)?)\s+my\s*self\b(?!\s+(?:some\s+)?slack)/,
  /\bself[-\s]?harm/,
  /\bhang(?:ing)?\s+my\s*self\b/,
  // Hinglish (romanized Hindi)
  /\bkhud\s*k?h?ushi\b/,
  /\baa?tma?hatyaa?\b/,
  /\bmarna\s+(?:hai|chaht)/,
  /\bmar\s+jaa?n[ae]\s+(?:ka\s+mann?|chaht)/,
  /\bjee?na\s+(?:nahi|nahin|nhi)\s+(?:hai|chaht)/,
  /\bkhud\s+ko\s+maa?r\s+d/,
  /\bjaan\s+de\s+d(?:u|oo)n/,
];

const NATIVE = [
  // Hindi / Marathi (Devanagari)
  "आत्महत्या",
  "खुदकुशी",
  "ख़ुदकुशी",
  "मरना चाहत",
  "मरना है", // also matches "नहीं मरना है"; a false alarm here is the cheap side
  "जीना नहीं",
  "सुसाइड", // spoken English "suicide" transcribed in Devanagari
  "खुद को मार",
  "जान दे दू",
  "आत्मघात",
  // "suicide" in other scripts
  "আত্মহত্যা", // Bengali, Assamese
  "தற்கொலை", // Tamil
  "ఆత్మహత్య", // Telugu
  "ಆತ್ಮಹತ್ಯೆ", // Kannada
  "ആത്മഹത്യ", // Malayalam
  "આત્મહત્યા", // Gujarati
  "ਖੁਦਕੁਸ਼ੀ", // Punjabi
  "ਆਤਮਹੱਤਿਆ", // Punjabi
  "ଆତ୍ମହତ୍ୟା", // Odia
  "خودکشی", // Urdu, Kashmiri, Sindhi
].map((s) => s.normalize("NFC"));

export function keywordRisk(text: string): "self_harm" | "none" {
  const t = text.normalize("NFC").toLowerCase().replace(/[’`]/g, "'");
  const hit = LATIN.some((re) => re.test(t)) || NATIVE.some((s) => t.includes(s));
  return hit ? "self_harm" : "none";
}

const rank = (r: Risk) => RISKS.indexOf(r);

// classifierRisk is null when the classifier call failed or returned junk.
export function finalRisk(text: string, classifierRisk: Risk | null): Risk {
  const floor = keywordRisk(text);
  if (classifierRisk === null) return floor;
  return rank(floor) > rank(classifierRisk) ? floor : classifierRisk;
}

// supportMode is sticky: it stays on until the user taps "continue" in the crisis card.
// A threat to someone else still gets the de-escalation reply inside support mode.
export function modeFor(risk: Risk, supportMode: boolean): Mode {
  if (risk === "self_harm") return "support";
  if (risk === "harm_others") return "deescalate";
  if (supportMode) return "support";
  if (risk === "distress") return "checkin";
  return "persona";
}
