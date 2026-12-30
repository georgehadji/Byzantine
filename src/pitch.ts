// Finds the pitch of a voice in a short stretch of sound, by the YIN method (de Cheveigné and Kawahara, 2002).

/** The voices of men and women who chant, with room to spare. */
const LOWEST = 70, HIGHEST = 900;
/** How far from a perfect repetition a period may be. Speech, breath and noise are further. */
const UNSURE = 0.18;
/** Root mean square under which nobody is singing. */
const SILENCE = 0.006;

/** How many samples `pitchOf` needs. */
export const windowFor = (rate: number) => Math.ceil(rate / LOWEST) * 2 + 2;

/** In Hz, or undefined where no single clear pitch sounds. */
export function pitchOf(sound: Float32Array, rate: number): number | undefined {
  const longest = Math.min(Math.ceil(rate / LOWEST), Math.floor(sound.length / 2) - 1);
  const shortest = Math.floor(rate / HIGHEST);
  const span = sound.length - longest - 1;
  let energy = 0;
  for (const v of sound) energy += v * v;
  if (Math.sqrt(energy / sound.length) < SILENCE) return undefined;

  // How much the sound differs from itself moved by each lag, against the average of the shorter lags.
  const differs = new Float32Array(longest + 2);
  differs[0] = 1;
  let sum = 0;
  for (let lag = 1; lag <= longest + 1; lag++) {
    let d = 0;
    for (let i = 0; i < span; i++) {
      const gap = sound[i] - sound[i + lag];
      d += gap * gap;
    }
    sum += d;
    differs[lag] = sum ? (d * lag) / sum : 1;
  }
  let lag = shortest;
  while (lag <= longest && differs[lag] > UNSURE) lag++;
  if (lag > longest) return undefined;
  while (lag < longest && differs[lag + 1] < differs[lag]) lag++; // down to the bottom of the dip
  const [before, at, after] = [differs[lag - 1], differs[lag], differs[lag + 1]];
  const bend = before - 2 * at + after;
  return rate / (lag + (bend ? (before - after) / (2 * bend) : 0));
}
