// What every maker of sound shares: the rate, the size of a step, and how a note is described to it.

export const SAMPLE_RATE = 44100;
/** Pitch and timbre are updated this often, about every 3 ms. */
export const BLOCK = 128;

export interface Segment {
  from: number;
  to: number;
  hz: number;
  /** The same pitch as the note before, so it needs a clear new start. */
  repeated?: boolean;
  joined?: boolean;
  /** In decibels. */
  force?: number;
  wave?: { touches: number; cents: number; seconds: number };
}

/** How far the voice is from the note, `left` seconds before the wave ends: quick touches with rests between them. */
export function waveCents({ touches, cents, seconds }: NonNullable<Segment['wave']>, left: number): number {
  const turn = touches * (1 - left / seconds);
  if (turn <= 0 || turn >= touches) return 0;
  return cents * Math.max(0, -Math.cos(2 * Math.PI * turn)) ** 1.5;
}

/** Adds to `out` the sound that starts at sample `offset`. Keeps its state, so call it for one stretch after another. */
export type Sounder = (out: Float32Array, offset: number) => void;

/** Numbers from -1 to 1 that look random and are the same every time. */
export function chance(seed: number) {
  let state = (seed * 0x9e3779b9) | 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return state / 0x80000000;
  };
}
