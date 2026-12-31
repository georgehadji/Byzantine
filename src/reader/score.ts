// Makes a score out of what was read: gives the φθορές and μαρτυρίες their notes and says where the melody
// does not arrive at the printed μαρτυρία, which means that something between the two was misread.
import { ALONG, GROUPS, parseNeumes } from '../neumes.ts';
import { LIKE_DI, LIKE_PA, NOTE_NAMES, mod7, noteName, parseNote } from '../notes.ts';
import type { NoteName } from '../notes.ts';
import type { ReadItem } from './layout.ts';

export interface ReadScore {
  /** The neumes as text, in the form of src/neumes.ts, one line for each printed line. */
  body: string;
  /** The first note, when the first μαρτυρία asks for another than the base of the ἦχος. */
  start: string;
  /** For each item, whether the melody up to its μαρτυρία fits. Undefined after the last μαρτυρία. */
  fits: (boolean | undefined)[][];
  /** For each item, the note the melody has reached with it, by the name it has there. */
  reached: string[][];
  /** For each item, whether something had to be left out because it cannot be sung as read. */
  cut: boolean[][];
}

/** With the one the sign is named after first: it stands for the others where the melody is on none of them. */
const startingAt = (first: NoteName, notes: readonly NoteName[]) => [first, ...notes.filter((note) => note !== first)];

/** The scale and note of each φθορά. A list means that the sign stands on any of these notes. */
export const PHTHORES: Record<string, { scale: string; notes: string[] }> = {
  ...Object.fromEntries(NOTE_NAMES.map((n) => [`ph-${n}`, { scale: 'diatonic', notes: [n] }])),
  'ph-ni2': { scale: 'diatonic', notes: ['ni'] },
  'ph-soft-di': { scale: 'soft', notes: startingAt('di', LIKE_DI) },
  'ph-soft-pa': { scale: 'soft', notes: startingAt('ke', LIKE_PA) },
  'ph-hard-di': { scale: 'hard', notes: startingAt('di', LIKE_DI) },
  'ph-hard-pa': { scale: 'hard', notes: startingAt('pa', LIKE_PA) },
  'ph-enharmonic': { scale: 'enharmonic', notes: ['ga', 'zo'] },
};
const CHROAI = ['zygos', 'kliton', 'spathi'];

/** Every φθορά and χρόα as the reader names it. */
export const PHTHORA_SIGNS = [...Object.keys(PHTHORES), ...CHROAI];

/** The letters over the neumes that name the ἴσον to hold from there on, or that let it follow the melody. */
export const DRONE_SIGNS = [...NOTE_NAMES, ALONG].map((name) => `drone-${name}`);

export const itemSteps = (item: ReadItem) =>
  item.kind === 'neume' && Object.hasOwn(GROUPS, item.name) ? GROUPS[item.name].moves.reduce((a, b) => a + b, 0) : 0;

/** `base` is the note the ἦχος starts from. */
export function writeScore(lines: ReadItem[][], base: string): ReadScore {
  const { items: flat, cut } = settle(lines.flat());
  let step = parseNote(base);
  /** What the last φθορά added to the written steps to get the names it gives. */
  let shift = 0;
  // A hymn may start on another note than its base; its first μαρτυρία tells, if it is near.
  const first = flat.findIndex((item) => item.kind === 'martyria');
  if (first > 0) {
    const arrived = step + flat.slice(0, first).reduce((sum, item) => sum + itemSteps(item), 0);
    step += nearest(arrived, flat[first].name) - arrived;
  } else if (first === 0) step = nearest(step, flat[0].name);
  const start = noteName(step);

  let from = 0;
  const fit: (boolean | undefined)[] = [];
  const reached: string[] = [];
  const words = flat.map((item, i) => {
    if (item.kind === 'martyria') {
      reached[i] = noteName(step + shift);
      const here = [step + shift, step].find((s) => NOTE_NAMES[mod7(s)] === item.name);
      fit.fill(here !== undefined, from, i);
      // Right after another μαρτυρία this one says where the next verse or hymn begins, so it can miss nothing.
      fit[i] = here !== undefined || flat[i - 1]?.kind === 'martyria';
      from = i + 1;
      if (here !== undefined) return `[${noteName(here)}]`;
      // From here on the print is right again, whatever was misread before it.
      const off = nearest(step + shift, item.name) - step - shift;
      step += off;
      return `[=${noteName(step + shift)}]`;
    }
    fit[i] = undefined;
    step += itemSteps(item);
    const before = shift;
    const signs = item.signs.filter((sign) => !DRONE_SIGNS.includes(sign)).map((sign) => {
      if (CHROAI.includes(sign)) return `@${sign}`;
      if (!Object.hasOwn(PHTHORES, sign)) return sign;
      const { scale, notes } = PHTHORES[sign];
      const named = NOTE_NAMES[mod7(step + shift)];
      const note = notes.includes(named) ? named : notes[0];
      shift = nearest(step, note) - step;
      return `@${scale}:${note}`;
    });
    reached[i] = noteName(step + shift);
    const neume = [item.name, ...signs].join('+'), drone = item.signs.find((sign) => DRONE_SIGNS.includes(sign))?.slice(6);
    if (!drone) return neume;
    if (drone === ALONG) return `[ison:${ALONG}] ${neume}`;
    // The letter does not say which octave. The drone holds the middle one, or the lower if the melody is well under that.
    const middle = parseNote(drone), held = step + shift < middle - 2 ? middle - 7 : middle;
    return `[ison:${noteName(held - shift + before)}] ${neume}`; // the φθορά of this neume comes after it
  });

  const byLine = <T>(list: T[]) => { let at = 0; return lines.map((line) => line.map(() => list[at++])); };
  return { body: byLine(words).map((line) => line.join(' ')).join('\n'), start, fits: byLine(fit), reached: byLine(reached), cut: byLine(cut) };
}

/** A misread sign can make a score that breaks the rules. Leaves out as little as makes it playable. */
function settle(items: ReadItem[]): { items: ReadItem[]; cut: boolean[] } {
  const fine = (words: string[]) => {
    try { return !!parseNeumes(words.join(' ')); } catch { return false; }
  };
  const word = (name: string, signs: string[]) => [name, ...signs.filter((sign) => !DRONE_SIGNS.includes(sign)).map((sign) => (PHTHORA_SIGNS.includes(sign) ? '@home' : sign))].join('+');
  const after = ['oligon', 'oligon', 'oligon'];
  const words: string[] = [];
  const cut: boolean[] = [];
  const settled = items.map((item, i): ReadItem => {
    if (item.kind === 'martyria') { words.push(`[${item.name}]`); cut.push(false); return item; }
    // Six neumes back is more than any γοργόν reaches.
    const fits = (name: string, signs: string[]) => fine([...words.slice(-6), word(name, signs), ...after]);
    let { name, signs } = item;
    const whole = fits(name, signs);
    if (!whole) {
      name = [name, name.split('-')[0], 'ison'].find((n) => fits(n, [])) ?? 'ison';
      const kept: string[] = [];
      for (const sign of signs) if (fits(name, [...kept, sign])) kept.push(sign);
      signs = kept;
    }
    words.push(word(name, signs));
    cut.push(!whole);
    return { ...item, name, signs };
  });
  // A γοργόν at the very end divides the beat with a note that is not there.
  for (let i = words.length - 1; i >= 0 && !fine(words); i--) {
    const signs = settled[i].signs.filter((sign) => !/gorgon/.test(sign));
    if (signs.length === settled[i].signs.length) continue;
    settled[i] = { ...settled[i], signs };
    words[i] = word(settled[i].name, signs);
    cut[i] = true;
  }
  return { items: settled, cut };
}

/** The step nearest to `step` with this note name. */
function nearest(step: number, name: string): number {
  return step + (mod7(parseNote(name) - step + 3) - 3);
}
