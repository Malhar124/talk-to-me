import { describe, expect, it } from "vitest";
import { CHARACTERS, characterFor } from "./characters";
import type { Voice } from "./schemas";
import { TEMPLATES, newPersona } from "./templates";

const persona = (relationship: string, voice: Voice = "shubh", name = "Someone", id = "persona-1") => ({
  id,
  name,
  relationship,
  voice,
});

describe("characterFor", () => {
  it.each([
    // [relationship, voice, name, group, gender]
    ["boss", "aditya", "Someone", "professional", "male"],
    ["boss", "ritu", "Someone", "professional", "female"],
    ["boss lady", "aditya", "Someone", "professional", "female"], // a word beats the voice
    ["landlord", "ritu", "Mr. Mehta", "professional", "male"], // so does an honorific in the name
    ["class teacher", "kavya", "Someone", "professional", "female"],
    ["mother", "shubh", "Someone", "parent", "female"], // default voice is male; the word wins
    ["", "shubh", "Mummy", "parent", "female"],
    ["mother-in-law", "shubh", "Someone", "parent", "female"],
    ["मम्मी", "shubh", "Someone", "parent", "female"],
    ["पापा", "ritu", "Someone", "parent", "male"],
    ["dad", "ritu", "Someone", "parent", "male"],
    ["grandpa", "ritu", "Someone", "elder", "male"],
    ["", "shubh", "Nani", "elder", "female"],
    ["दादी", "shubh", "Someone", "elder", "female"],
    ["friend", "kavya", "Someone", "peer", "female"],
    ["ex-boyfriend", "kavya", "Someone", "peer", "male"],
    ["didi", "shubh", "Someone", "peer", "female"],
    ["neighbour", "neha", "Someone", "peer", "female"], // unknown word: voice decides
    ["", "rohan", "Someone", "peer", "male"],
  ] as const)("%s / voice %s / name %s -> %s %s", (relationship, voice, name, group, gender) => {
    expect(characterFor(persona(relationship, voice, name))).toMatchObject({ group, gender });
  });

  it("uses age words to pick between the two looks of a group", () => {
    expect(characterFor(persona("senior manager", "aditya")).id).toBe("pro-senior-m");
    expect(characterFor(persona("intern buddy at work boss", "aditya")).id).toBe("pro-young-m");
  });

  it("gives the same persona the same character every time", () => {
    const p = persona("friend", "kavya", "Asha", "abc-123");
    expect(characterFor(p)).toBe(characterFor({ ...p }));
  });

  it("spreads personas of the same kind over both looks", () => {
    const ids = new Set(Array.from({ length: 20 }, (_, i) => characterFor(persona("friend", "kavya", "X", `id-${i}`)).id));
    expect(ids.size).toBe(2);
  });

  it.each(TEMPLATES)("gives the $label example a fitting character", ({ label, fields }) => {
    const expected = { "My boss": "professional", "My mom": "parent" }[label];
    expect(characterFor(newPersona(fields)).group).toBe(expected);
  });

  it("has a character for every group and gender", () => {
    for (const group of ["elder", "parent", "professional", "peer"])
      for (const gender of ["female", "male"])
        expect(CHARACTERS.some((c) => c.group === group && c.gender === gender)).toBe(true);
  });
});
