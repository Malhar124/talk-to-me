import { describe, expect, it } from "vitest";
import { LISTENING, WHILE_PLAYING, newVad, vadStep, type VadConfig } from "./vad";

// Feeds mic levels in 50 ms frames, as the recorder does, and returns each event with its time.
function run(segments: [level: number, ms: number][], config: VadConfig = LISTENING, noise = 0.005) {
  let vad = newVad(noise);
  let t = 0;
  const events: string[] = [];
  for (const [level, ms] of segments) {
    for (let i = 0; i < ms; i += 50) {
      t += 50;
      const [next, event] = vadStep(vad, level, 50, config);
      vad = next;
      if (event) events.push(`${event}@${t}`);
    }
  }
  return events;
}

const QUIET = 0.004;
const SPEECH = 0.12;

describe("vadStep", () => {
  it("stays silent in a quiet room", () => {
    expect(run([[QUIET, 5000]])).toEqual([]);
  });

  it("starts after 150 ms of speech and ends after 900 ms of silence", () => {
    expect(run([[QUIET, 500], [SPEECH, 1000], [QUIET, 1500]])).toEqual(["start@650", "end@2400"]);
  });

  it("ignores a short click or a cough", () => {
    expect(run([[QUIET, 500], [0.3, 100], [QUIET, 1000]])).toEqual([]);
  });

  it("keeps the turn open through a normal pause between words", () => {
    expect(run([[SPEECH, 600], [QUIET, 600], [SPEECH, 600], [QUIET, 1000]])).toEqual(["start@150", "end@2700"]);
  });

  it("does not take a steady background hum for speech, once it knows the room", () => {
    expect(run([[0.04, 5000]], LISTENING, 0.04)).toEqual([]);
  });

  it("still hears speech over that hum", () => {
    expect(run([[0.04, 1000], [0.2, 500]], LISTENING, 0.04)).toEqual(["start@1150"]);
  });

  it("learns a quieter room after a noisy start", () => {
    expect(run([[QUIET, 3000], [0.05, 300]], LISTENING, 0.03)).toEqual(["start@3150"]);
  });

  describe("while the persona is speaking", () => {
    it("does not treat its own voice leaking into the mic as the user", () => {
      expect(run([[0.04, 3000]], WHILE_PLAYING)).toEqual([]);
    });

    it("lets the user interrupt by talking clearly for 400 ms", () => {
      expect(run([[0.2, 600]], WHILE_PLAYING)).toEqual(["start@400"]);
    });
  });
});
