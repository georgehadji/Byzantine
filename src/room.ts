// A stone church: a short wait, then an echo that thickens and loses its high notes first.
import { SAMPLE_RATE } from './sound.ts';
import type { Sounder } from './sound.ts';

const DELAYS = [1433, 1601, 1867, 2053, 2251, 2399, 2687, 2903];
const DIFFUSERS = [142, 379, 107, 277];

export interface Church {
  /** Strength of the echo. */
  mix: number;
  /** How long the low notes take to die away. */
  seconds: number;
  /** How well the walls keep the high notes: 1 as long as the low ones. */
  hardness: number;
}

export function church({ mix, seconds, hardness }: Church): Sounder {
  const wait = new Float32Array(Math.round(0.022 * SAMPLE_RATE));
  const diffusers = DIFFUSERS.map((n) => new Float32Array(n));
  const lines = DELAYS.map((n) => new Float32Array(n));
  const keep = DELAYS.map((n) => 10 ** ((-3 * n) / (seconds * SAMPLE_RATE)));
  const dull = new Float64Array(DELAYS.length), heard = new Float64Array(DELAYS.length);
  let low = 0;
  return (out, offset) => {
    for (let i = 0; i < out.length; i++) {
      const n = offset + i;
      let x = wait[n % wait.length];
      wait[n % wait.length] = out[i];
      low += 0.02 * (x - low); // no rumble
      x -= low;
      for (const line of diffusers) {
        const at = n % line.length, y = line[at];
        line[at] = x + 0.6 * y;
        x = y - 0.6 * line[at];
      }
      let sum = 0;
      for (let j = 0; j < lines.length; j++) {
        dull[j] += hardness * (lines[j][n % DELAYS[j]] * keep[j] - dull[j]);
        heard[j] = dull[j];
        sum += dull[j];
      }
      let wet = 0;
      for (let j = 0; j < lines.length; j++) {
        lines[j][n % DELAYS[j]] = x + heard[j] - sum / 4; // each line feeds all the others, and nothing is gained
        wet += j % 2 ? -heard[j] : heard[j];
      }
      out[i] += wet * mix;
    }
  };
}
