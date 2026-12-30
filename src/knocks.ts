// The beat, tapped behind the melody.
import { SAMPLE_RATE } from './sound.ts';
import type { Sounder } from './sound.ts';

/** Short knocks on wood, the same for every beat: the notation has no bars. */
export function knocks(times: number[], level: number): Sounder {
  const length = Math.round(0.08 * SAMPLE_RATE);
  const starts = times.map((seconds) => Math.round(seconds * SAMPLE_RATE));
  return (out, offset) => {
    for (const start of starts) {
      for (let i = Math.max(0, start - offset); i < Math.min(out.length, start - offset + length); i++) {
        const t = (offset + i - start) / SAMPLE_RATE;
        const strike = Math.min(1, t / 0.001) * Math.exp(-t / 0.012);
        out[i] += level * strike * (Math.sin(2 * Math.PI * 1150 * t) + 0.5 * Math.sin(2 * Math.PI * 1890 * t));
      }
    }
  };
}
