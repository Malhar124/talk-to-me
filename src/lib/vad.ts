// Voice activity detection: decides when the user starts and stops talking, from the mic's
// loudness (RMS, 0 to 1) sampled every 50 ms. Pure, so it is tested without a browser.

export type VadConfig = {
  /** Loud this long before it counts as speech, so clicks and coughs do not. */
  onsetMs: number;
  /** Quiet this long after speech ends the turn. Shorter cuts people off mid-thought. */
  endSilenceMs: number;
  /** Speech must be this many times louder than the room's background level... */
  ratio: number;
  /** ...and at least this loud. */
  floor: number;
};

// shortcut: fixed thresholds tuned by reasoning, not on phones yet. Tune on real devices.
export const LISTENING: VadConfig = { onsetMs: 150, endSilenceMs: 900, ratio: 3, floor: 0.015 };
// While the persona speaks, its own voice can leak into the mic despite echo cancellation:
// demand louder, longer speech before treating it as the user interrupting.
export const WHILE_PLAYING: VadConfig = { onsetMs: 400, endSilenceMs: 900, ratio: 6, floor: 0.05 };

export type Vad = { noise: number; voicedMs: number; silenceMs: number; speaking: boolean };

export const newVad = (noise = 0.005): Vad => ({ noise, voicedMs: 0, silenceMs: 0, speaking: false });

export function vadStep(v: Vad, level: number, dtMs: number, c: VadConfig): [Vad, "start" | "end" | null] {
  const loud = level > Math.max(c.floor, v.noise * c.ratio);
  // Learn the background level from quiet frames only, so speech never raises it.
  const noise = loud ? v.noise : v.noise * 0.9 + level * 0.1;

  if (!v.speaking) {
    const voicedMs = loud ? v.voicedMs + dtMs : 0;
    if (voicedMs >= c.onsetMs) return [{ noise, voicedMs: 0, silenceMs: 0, speaking: true }, "start"];
    return [{ ...v, noise, voicedMs }, null];
  }

  const silenceMs = loud ? 0 : v.silenceMs + dtMs;
  if (silenceMs >= c.endSilenceMs) return [newVad(noise), "end"];
  return [{ ...v, noise, silenceMs }, null];
}
