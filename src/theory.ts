// Intervals, modes and attractions of the 1881-83 Patriarchal Committee.
// All pitches are integers in μόρια (72 to the octave). The Committee writes
// τμήματα (36 to the octave), so every number here is twice the printed one.
// "§" refers to its Στοιχειώδης Διδασκαλία (Constantinople 1888); see docs/theory.md.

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

/** Seven intervals starting at `from`; the pattern repeats at the octave. */
interface Scale { from: NoteName; steps: number[] }

export const SCALES = {
  diatonic: { from: 'ni', steps: [12, 10, 8, 12, 12, 10, 8] }, // §7, §55
  soft: { from: 'ni', steps: [8, 14, 8, 12, 8, 14, 8] }, // §65
  hard: { from: 'pa', steps: [6, 20, 4, 12, 6, 20, 4] }, // §96
  hardDiatonic: { from: 'pa', steps: [6, 20, 4, 12, 10, 8, 12] }, // §96 note 1: Δι upwards is diatonic
  enharmonic: { from: 'ga', steps: [12, 12, 6, 12, 12, 12, 6] }, // §73, §104
  diatonicEnharmonic: { from: 'pa', steps: [10, 8, 12, 12, 6, 12, 12] }, // §88, second scale
} satisfies Record<string, Scale>;
export type ScaleName = keyof typeof SCALES;

/** Distance in μόρια from the scale's own first note to `step`. */
function rawMoria(scale: ScaleName, step: number): number {
  const { from, steps } = SCALES[scale];
  const rel = step - NOTE_NAMES.indexOf(from as NoteName);
  const within = steps.slice(0, mod7(rel)).reduce((a, b) => a + b, 0);
  return Math.floor(rel / 7) * OCTAVE + within;
}

export const interval = (scale: ScaleName, low: number, high: number) =>
  rawMoria(scale, high) - rawMoria(scale, low);

/** χρόες (§122): offsets in μόρια from the note that carries the sign, keyed by steps from it. */
export const CHROAI = {
  spathi: { '-1': -4, '0': 0, '1': 4 },
  zygos: { '-4': -42, '-3': -24, '-2': -20, '-1': -4, '0': 0 },
  kliton: { '-4': -42, '-3': -30, '-2': -16, '-1': -4, '0': 0 },
} as const;
export type ChroaName = keyof typeof CHROAI;

/** What an attraction rule may look at. "Next" and "previous" skip repeats of the same note. */
export interface MelodicContext {
  step: number;
  previous?: number;
  next?: number;
  /** Highest step of the phrase. */
  phraseMax: number;
  /** The note the phrase spends most time on. */
  phraseDwell: number;
}

export interface Attraction {
  note: NoteName;
  moria: number;
  when: (c: MelodicContext) => boolean;
  source: string;
}

const always = () => true;
const rising = (c: MelodicContext) => c.next !== undefined && c.next > c.step;
const falling = (c: MelodicContext) => c.next !== undefined && c.next < c.step;
const isPeak = (c: MelodicContext) => c.phraseMax <= c.step;
const dwellsOn = (note: NoteName) => (c: MelodicContext) => NOTE_NAMES[mod7(c.phraseDwell)] === note;
const beside = (note: NoteName) => (c: MelodicContext) =>
  [c.previous, c.next].some((s) => s !== undefined && NOTE_NAMES[mod7(s)] === note && Math.abs(s - c.step) === 1);

const rule = (note: NoteName, moria: number, when: Attraction['when'], source: string): Attraction =>
  ({ note, moria, when, source });

export type Style = 'sticheraric' | 'heirmologic' | 'papadic';

export interface Mode {
  /** The base, by its written name. Every base sits on its diatonic pitch. */
  base: string;
  scale: ScaleName;
  /** Name the base takes when the τροχός or a transposition renames it. */
  baseNamed?: string;
  /** First matching rule for a note wins. Rules the book calls "sometimes" are left out. */
  attractions: Attraction[];
}

const plagalFourth: Attraction[] = [
  rule('pa', 4, rising, '§114'),
  rule('pa', 2, always, '§114 (mostly)'),
  rule('vou', 2, rising, '§114'),
  rule('ga', 4, rising, '§114'),
  rule('zo', 4, rising, '§114'),
];
const firstDiphonic = rule('di', -4, (c) => dwellsOn('ga')(c) && c.phraseMax <= c.step, '§60');
const hardGa = rule('ga', 2, (c) => dwellsOn('di')(c) && !falling(c), '§99');

const first: Mode = { base: 'pa', scale: 'diatonic', attractions: [firstDiphonic] };
const second: Mode = { base: 'di', scale: 'soft', attractions: [rule('ga', 4, rising, '§68')] };
const third: Mode = { base: 'ga', scale: 'enharmonic', attractions: [rule('vou', 2, rising, '§76')] };
const plagalFirst: Mode = {
  base: 'pa', scale: 'diatonic',
  attractions: [rule('zo', -6, (c) => isPeak(c) && falling(c), '§91')],
};
const plagalSecond: Mode = { base: 'pa', scale: 'hard', attractions: [hardGa] };
const grave: Mode = {
  base: 'ga', scale: 'enharmonic',
  attractions: [
    rule('ke', 2, rising, '§107 (mostly)'),
    rule('pa', 2, rising, '§107 (mostly)'),
    rule('vou', 2, rising, '§107'),
  ],
};
const plagalFourthMode: Mode = { base: 'ni', scale: 'diatonic', attractions: plagalFourth };

/** Modes 1-4 are the authentic ones, 5-8 are πλ. Α΄, πλ. Β΄, Βαρύς and πλ. Δ΄. */
export const MODES: Record<number, Record<Style, Mode>> = {
  1: {
    sticheraric: first,
    papadic: first,
    heirmologic: {
      base: 'pa', scale: 'diatonic',
      attractions: [
        rule('vou', 2, rising, '§59'),
        rule('ga', 8, rising, '§59'),
        rule('zo', -6, (c) => isPeak(c) || falling(c), '§59'),
      ],
    },
  },
  2: {
    sticheraric: second,
    papadic: second,
    // §67 note 1: the heirmologic melodies of Β΄ and πλ. Β΄ use each other's scale.
    heirmologic: plagalSecond,
  },
  3: {
    sticheraric: third,
    heirmologic: third,
    // p. 53 note 1: Νη is carried to Γα and the melody follows πλ. Δ΄.
    papadic: { base: 'ga', baseNamed: 'ni', scale: 'diatonic', attractions: plagalFourth },
  },
  4: {
    sticheraric: { base: 'pa', scale: 'diatonic', attractions: [rule('ga', 2, rising, '§83')] },
    heirmologic: {
      base: 'vou', scale: 'diatonic',
      attractions: [
        rule('pa', 6, rising, '§83 (mostly)'),
        rule('zo', -2, (c) => falling(c) && (c.previous ?? c.step) < c.step, '§83'),
      ],
    },
    papadic: {
      base: 'di', scale: 'diatonic',
      attractions: [
        rule('ke', 4, dwellsOn('zo'), '§83'),
        rule('ke', 2, always, '§83 (mostly)'),
        rule('ga', 8, rising, '§83 with §59'),
      ],
    },
  },
  5: {
    sticheraric: plagalFirst,
    papadic: plagalFirst,
    // §91: from Κε the melody moves up and down as if from Πα.
    heirmologic: { base: 'ke', baseNamed: 'pa', scale: 'diatonic', attractions: [] },
  },
  6: {
    sticheraric: plagalSecond,
    papadic: plagalSecond,
    heirmologic: { base: 'di', scale: 'soft', attractions: [hardGa] },
  },
  7: {
    sticheraric: grave,
    heirmologic: grave,
    papadic: {
      base: 'zo,', scale: 'diatonic',
      attractions: [rule('ga', 6, rising, '§107'), rule('ke', 6, beside('zo'), '§107')],
    },
  },
  8: { sticheraric: plagalFourthMode, heirmologic: plagalFourthMode, papadic: plagalFourthMode },
};
