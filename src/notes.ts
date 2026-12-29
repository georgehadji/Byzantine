// Note names and pitch units, shared by the notation and every theory.

/** Pitches are in μόρια, 72 to the octave. A school that divides it otherwise converts, and may use fractions. */
export const OCTAVE = 72;
export const NOTE_NAMES = ['ni', 'pa', 'vou', 'ga', 'di', 'ke', 'zo'] as const;
export type NoteName = (typeof NOTE_NAMES)[number];

/** Steps count diatonic degrees from the middle Νη: Ζω below it is -1, the upper Νη is 7. */
export const mod7 = (step: number) => ((step % 7) + 7) % 7;

/** `zo,` is the Ζω below Νη, `zo` the one above Κε, `pa'` the upper Πα. */
export function parseNote(text: string): number {
  const m = /^([a-z]+)(,*|'*)$/.exec(text);
  const index = m ? NOTE_NAMES.indexOf(m[1] as NoteName) : -1;
  if (!m || index < 0) throw new Error(`Unknown note "${text}"`);
  return index + 7 * (m[2].startsWith(',') ? -m[2].length : m[2].length);
}

export function noteName(step: number): string {
  const octave = Math.floor(step / 7);
  return NOTE_NAMES[mod7(step)] + (octave < 0 ? ','.repeat(-octave) : "'".repeat(octave));
}

export const STYLES = ['sticheraric', 'heirmologic', 'papadic'] as const;
export type Style = (typeof STYLES)[number];
