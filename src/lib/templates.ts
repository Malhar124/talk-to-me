import type { Persona } from "./schemas";

// randomUUID needs a secure context; plain-http LAN testing does not have one.
const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;

export function newPersona(fields: Partial<Omit<Persona, "id">> = {}): Persona {
  return {
    id: newId(),
    name: "",
    relationship: "",
    personality: "",
    speakingStyle: "",
    background: "",
    language: "auto",
    voice: "shubh",
    pace: 1,
    pitch: 0,
    ...fields,
  };
}

// Starting points the tester can edit. Plain, realistic people, not caricatures.
export const TEMPLATES: { label: string; fields: Partial<Omit<Persona, "id">> }[] = [
  {
    label: "My boss",
    fields: {
      name: "Mr. Mehta",
      relationship: "boss",
      personality:
        "Demanding and impatient. Wants everything yesterday and rarely says thank you, but respects people who push back with facts.",
      speakingStyle: "Short sentences. Office words like 'bandwidth', 'ASAP' and 'loop me in'. Mixes Hindi and English.",
      background: "Runs the sales team. Moves meetings without notice. Is under pressure from his own manager.",
      voice: "aditya",
    },
  },
  {
    label: "My mom",
    fields: {
      name: "Mummy",
      relationship: "mother",
      personality: "Loving and worried, a little dramatic. Gives advice nobody asked for, about food, sleep and marriage.",
      speakingStyle: "Warm and emotional. Asks many questions. Calls the user 'beta'.",
      background: "Lives in the home town. Calls every evening. Wants the user to eat properly and visit more.",
      voice: "ritu",
    },
  },
];
