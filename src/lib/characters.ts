// A fixed cast of illustrated characters. Each persona gets one from its relationship, name and
// voice, so the same persona always shows the same face and nothing extra is stored.
import { VOICES, type Persona } from "./schemas";

export type Group = "elder" | "parent" | "professional" | "peer";
export type Gender = "female" | "male";
type Age = "younger" | "older";

export type Hair = "bun" | "long" | "bob" | "ponytail" | "curly" | "short" | "side" | "quiff" | "messy" | "bald";
export type Outfit = "drape" | "shawl" | "collar" | "blazer" | "tie" | "kurta" | "hoodie" | "tshirt";
type Extra = "glasses" | "bindi" | "studs" | "hoops" | "noseStud" | "mustache" | "beard" | "stubble";

export type Character = {
  id: string;
  group: Group;
  gender: Gender;
  age?: Age; // only in groups with two looks
  bg: string;
  skin: string;
  hair: Hair;
  hairColor: string;
  outfit: Outfit;
  clothes: string;
  accent: string;
  extras: Extra[];
};

export const CHARACTERS: Character[] = [
  { id: "elder-f", group: "elder", gender: "female", bg: "#f9d98b", skin: "#a86b45", hair: "bun", hairColor: "#dedad3", outfit: "drape", clothes: "#7a3e6e", accent: "#1f6f63", extras: ["glasses", "bindi", "studs"] },
  { id: "elder-m", group: "elder", gender: "male", bg: "#bfe3d8", skin: "#8d5a3b", hair: "bald", hairColor: "#e8e5df", outfit: "shawl", clothes: "#f1ead8", accent: "#8a5a3c", extras: ["glasses", "mustache"] },
  { id: "parent-f", group: "parent", gender: "female", bg: "#f4c4bd", skin: "#b97b4f", hair: "long", hairColor: "#2b1d17", outfit: "drape", clothes: "#1f6f63", accent: "#c63a30", extras: ["bindi", "studs"] },
  { id: "parent-m", group: "parent", gender: "male", bg: "#c9dcf2", skin: "#9a6440", hair: "short", hairColor: "#2b211c", outfit: "collar", clothes: "#2f6fb5", accent: "#ffffff", extras: ["mustache"] },
  { id: "pro-senior-f", group: "professional", gender: "female", age: "older", bg: "#e3d3ee", skin: "#c58c62", hair: "bob", hairColor: "#3a2a22", outfit: "blazer", clothes: "#13322d", accent: "#f3f6f4", extras: ["glasses", "studs"] },
  { id: "pro-senior-m", group: "professional", gender: "male", age: "older", bg: "#f9d98b", skin: "#7c4a2d", hair: "side", hairColor: "#5f5a55", outfit: "tie", clothes: "#2b3a55", accent: "#c63a30", extras: ["beard"] },
  { id: "pro-young-f", group: "professional", gender: "female", age: "younger", bg: "#bfe3d8", skin: "#8a5434", hair: "ponytail", hairColor: "#1e1512", outfit: "blazer", clothes: "#1f6f63", accent: "#f3f6f4", extras: ["studs"] },
  { id: "pro-young-m", group: "professional", gender: "male", age: "younger", bg: "#f4c4bd", skin: "#b5774a", hair: "quiff", hairColor: "#1e1512", outfit: "collar", clothes: "#e9eef5", accent: "#2f6fb5", extras: ["glasses"] },
  { id: "peer-young-f", group: "peer", gender: "female", age: "younger", bg: "#bfe3d8", skin: "#6f4127", hair: "curly", hairColor: "#1a1210", outfit: "hoodie", clothes: "#f2a516", accent: "#ffffff", extras: ["hoops"] },
  { id: "peer-adult-f", group: "peer", gender: "female", age: "older", bg: "#c9dcf2", skin: "#c08458", hair: "long", hairColor: "#2a1a14", outfit: "kurta", clothes: "#c63a30", accent: "#f2a516", extras: ["noseStud", "studs"] },
  { id: "peer-young-m", group: "peer", gender: "male", age: "younger", bg: "#d9e8c4", skin: "#a5693f", hair: "messy", hairColor: "#1a1210", outfit: "tshirt", clothes: "#2f6fb5", accent: "#ffffff", extras: ["stubble"] },
  { id: "peer-adult-m", group: "peer", gender: "male", age: "older", bg: "#e3d3ee", skin: "#7a4527", hair: "short", hairColor: "#1a1210", outfit: "collar", clothes: "#3f7a2a", accent: "#ffffff", extras: ["beard"] },
];

type Hint = { group?: Group; gender?: Gender; age?: Age };

// English, romanised Indian words and Devanagari. Words in other scripts fall back to the voice.
const WORDS = new Map<string, Hint>();
const add = (list: string, hint: Hint) => list.split(" ").forEach((w) => WORDS.set(w, hint));
add("grandma grandmother granny nani dadi aaji ammamma paati नानी दादी आजी", { group: "elder", gender: "female" });
add("grandpa grandfather grandad granddad nana dada ajoba thatha नाना दादा आजोबा", { group: "elder", gender: "male" });
add("grandparent grandparents", { group: "elder" });
add("mother mom mum mummy mommy mumma maa amma ammi aai mataji माँ मां मम्मी माता माताजी अम्मा आई", { group: "parent", gender: "female" });
add("aunt aunty auntie chachi mausi bua mami चाची मौसी बुआ मामी", { group: "parent", gender: "female" });
add("father dad daddy papa pappa pitaji baba abba abbu appa achan nanna babuji पापा पिता पिताजी बाबा अब्बा बाबूजी", { group: "parent", gender: "male" });
add("uncle chacha mamu tau fufa चाचा ताऊ", { group: "parent", gender: "male" });
add("parent parents", { group: "parent" });
add("boss manager supervisor lead teacher professor prof principal doctor dr landlord owner client customer colleague coworker hr mentor coach tutor recruiter interviewer officer बॉस मैनेजर टीचर अध्यापक मालिक", { group: "professional" });
add("landlady headmistress", { group: "professional", gender: "female" });
add("ceo founder director chief head", { group: "professional", age: "older" });
add("intern trainee fresher", { group: "professional", age: "younger" });
add("friend bestie bff buddy dost yaar mate roommate flatmate classmate neighbour neighbor cousin partner ex crush दोस्त यार", { group: "peer" });
add("boyfriend bf husband hubby pati brother bro bhai bhaiya bhaiyya anna भाई भैया पति", { group: "peer", gender: "male" });
add("girlfriend gf wife wifey patni biwi sister sis didi behen bahan akka दीदी बहन पत्नी", { group: "peer", gender: "female" });
add("son beta बेटा", { group: "peer", gender: "male", age: "younger" });
add("daughter beti बेटी", { group: "peer", gender: "female", age: "younger" });
add("mr sir he him man guy boy", { gender: "male" });
add("mrs ms miss madam maam lady woman girl she her मैडम", { gender: "female" });
add("young younger little junior student kid teen teenager college school chhota choti", { age: "younger" });
add("senior old older elder big bada badi", { age: "older" });

const GROUP_ORDER: Group[] = ["elder", "parent", "professional", "peer"];

function hints(text: string): Hint[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, "") // "ma'am" -> "maam"
    .split(/[^\p{L}\p{M}]+/u)
    .flatMap((w) => WORDS.get(w) ?? []);
}

const strongest = (hs: Hint[]) => GROUP_ORDER.map((g) => hs.find((h) => h.group === g)).find(Boolean);

function hash(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// The relationship decides the group, the name only when the relationship says nothing.
// Gender comes from the deciding word, then any gendered word, then the voice.
export function characterFor(p: Pick<Persona, "id" | "name" | "relationship" | "voice">): Character {
  const rel = hints(p.relationship);
  const all = [...rel, ...hints(p.name)];
  const lead = strongest(rel) ?? strongest(all);
  const group = lead?.group ?? "peer";
  const gender = lead?.gender ?? all.find((h) => h.gender)?.gender ?? (VOICES[p.voice].includes("(female)") ? "female" : "male");
  const age = [lead, ...all].find((h) => h?.age)?.age;
  const options = CHARACTERS.filter((c) => c.group === group && c.gender === gender);
  return options.find((c) => age && c.age === age) ?? options[hash(p.id) % options.length];
}
