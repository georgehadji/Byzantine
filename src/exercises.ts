// Exercises made from a school's own data: every scale by step and by leaps, and every χρόα around its note.
// A school that adds a scale or a χρόα gets its exercises without any change here.
import { GROUPS, parseScore } from './neumes.ts';
import type { Score } from './neumes.ts';
import type { Performance } from './engine.ts';
import type { Label } from './label.ts';
import { noteName, parseNote } from './notes.ts';
import { truePitch } from './theory.ts';
import { DEFAULT_THEORY, THEORIES } from './theories/index.ts';
import type { TheoryName } from './theories/index.ts';

export interface Exercise {
  id: string;
  kind: 'scale' | 'chroa';
  /** The scale or χρόα it belongs to; the id of its plain exercise. */
  of: string;
  title: Label;
  /** How a scale is walked. A χρόα has only one way. */
  drill?: Drill;
  score: Score;
}

/** One way to walk an octave, for any scale. */
export interface Drill {
  label: Label;
  /** Its leaps are among those the hymns in scores/ use most; see docs/hymns.md. */
  common: boolean;
  /** Degrees above the base, 0 to 7, in stretches. Each stretch ends on a longer note. */
  path: number[][];
}

const TEMPO = 72;
const TOP = 7;
const range = (from: number, to: number) =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + Math.sign(to - from) * i);

/** The same leap from every degree: up 0 2, 1 3, 2 4 and so on, then down 7 5, 6 4, 5 3. */
function leaps(size: number): number[][] {
  const up = range(0, TOP - size).flatMap((low) => [low, low + size]);
  return [up, up.toReversed().slice(1)]; // the top is held once
}

/** Each leap from the base, filled in by step on the way back; then the same from the top. */
function andBack(sizes: number[]): number[][] {
  const up = sizes.map((size) => range(size, 0));
  const mirrored = up.map((stretch) => stretch.map((degree) => TOP - degree));
  return [[0], ...up, range(1, TOP), ...mirrored, range(TOP - 1, 0)];
}

/** Ever wider leaps from the base, then from the top. */
function fan(): number[][] {
  const up = range(1, TOP).flatMap((degree) => [0, degree]);
  return [up, up.map((degree) => TOP - degree).slice(1)];
}

/** The first one is the scale itself. */
export const DRILLS: Record<string, Drill> = {
  steps: { label: { el: 'Με τη σειρά', en: 'Step by step' }, common: true, path: [range(0, TOP), range(TOP - 1, 0)] },
  thirds: { label: { el: 'Τρίτες', en: 'Thirds' }, common: true, path: leaps(2) },
  fourths: { label: { el: 'Τετάρτες', en: 'Fourths' }, common: true, path: leaps(3) },
  fifths: { label: { el: 'Πέμπτες', en: 'Fifths' }, common: true, path: leaps(4) },
  back: { label: { el: 'Πήδημα και επιστροφή', en: 'Leap and return' }, common: true, path: andBack([2, 3, 4]) },
  sixths: { label: { el: 'Έκτες', en: 'Sixths' }, common: false, path: leaps(5) },
  sevenths: { label: { el: 'Έβδομες', en: 'Sevenths' }, common: false, path: leaps(6) },
  fan: { label: { el: 'Από δεύτερη ως οκτάβα', en: 'From second to octave' }, common: false, path: fan() },
};

/** The neumes of the exercises, one for each move of up to an octave. */
const PLAIN = ['ison', 'oligon', 'oligon-kentima', 'oligon-kentima-above', 'oligon-ypsili-right', 'oligon-ypsili-left',
  'oligon-kentima-ypsili-right', 'oligon-kentima-ypsili-above', 'apostrophos', 'elafron', 'elafron-apostrophos', 'chamili',
  'chamili-apostrophos', 'chamili-elafron', 'chamili-elafron-apostrophos'];
const neumeFor = new Map(PLAIN.map((name) => [GROUPS[name].moves[0], name]));

/** The path as a score. It starts and ends on the note that carries the sign. */
function write({ el: title }: Label, note: string, sign: string, path: number[][]): Score {
  let at = 0;
  const stretches = path.map((stretch) => stretch.map((degree) => {
    const move = degree - at;
    at = degree;
    return neumeFor.get(move);
  }).join(' '));
  const ends = path.map((stretch, i) => {
    const { length } = stretch, end = noteName(parseNote(note) + stretch[length - 1]);
    return `${i < path.length - 1 ? '+klasma' : '+dipli'}${length > 1 ? ` [${end}]` : ''}\n`; // a μαρτυρία ends each phrase
  });
  const neumes = `[ison:${note}] ${stretches.map((s, i) => s + ends[i]).join('').replace('ison', `ison+${sign}`)}`;
  // The mode only lends its pitch.
  return { ...parseScore(`title: ${title}\nmode: 8\nstyle: papadic\ntempo: ${TEMPO}\nstart: ${note}\n---\n${neumes}`), plain: true };
}

export function exercises(school: TheoryName = DEFAULT_THEORY): Exercise[] {
  const { scales, chroai } = THEORIES[school];
  return [
    ...Object.entries(scales).flatMap(([name, { label, from }]) =>
      Object.entries(DRILLS).map(([way, drill]): Exercise => {
        const of = `scale:${name}`;
        return {
          id: way === 'steps' ? of : `${of}:${way}`, kind: 'scale', of, title: label, drill,
          score: write(label, from, `@${name}:${from}`, drill.path),
        };
      })),
    ...Object.entries(chroai).map(([name, { label, on, moved }]): Exercise => {
      const reach = Object.keys(moved).map(Number);
      const turns = [Math.min(...reach), Math.max(...reach), 0].filter((turn, i, all) => turn !== (all[i - 1] ?? 0));
      const path = turns.map((turn, i) => range(turns[i - 1] ?? 0, turn).slice(i ? 1 : 0));
      const id = `chroa:${name}`;
      return { id, kind: 'chroa', of: id, title: label, score: write(label, on, `@${name}`, path) };
    }),
  ];
}

/** The notes an ἴσον can be held on, from the low Δι to the upper Νη, in μόρια above the middle Νη. */
export function isonNotes(school: TheoryName = DEFAULT_THEORY): { name: string; moria: number }[] {
  const theory = THEORIES[school];
  return range(parseNote('di,'), parseNote("ni'")).map((step) => ({ name: noteName(step), moria: truePitch(theory, step) }));
}

const HOUR = 3600;
/** An ἴσον alone, to sing over. It ends by itself if the phone is forgotten. */
export function isokratima({ name, moria }: { name: string; moria: number }): Performance {
  return { title: '', theory: DEFAULT_THEORY, tempo: 60, beats: HOUR, melody: [], ison: [{ name, moria, startBeat: 0, beats: HOUR }], stations: [] };
}
