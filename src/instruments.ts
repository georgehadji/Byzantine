// Everything that can sing or play a melody. Each names its way of making sound and gives it its numbers, so a new one is
// an entry in INSTRUMENTS, and nothing else has to know how it works. docs/voices.md says where the numbers come from.
import { bow } from './bowed.ts';
import type { Bowed } from './bowed.ts';
import type { Label } from './label.ts';
import { pluck } from './plucked.ts';
import type { Plucked } from './plucked.ts';
import { sing, singTogether } from './singer.ts';
import type { Singer } from './singer.ts';
import type { Segment, Sounder } from './sound.ts';

export interface Instrument {
  /** Shown to the user. An instrument without a label is for tests only. */
  label?: Label;
  /** Multiplies the written pitch. */
  octave?: number;
  /** Heard without the church. */
  dry?: true;
  /** Makes the sound of a melody. `beat` is the length of one beat in seconds. */
  play: (melody: Segment[], beat: number) => Sounder;
}

/** The resonances above the vowel: the third to fifth stand close together, which gives a trained voice its ring. */
const THROAT = [
  { hz: 2480, width: 130 }, { hz: 2820, width: 150 }, { hz: 3250, width: 200 }, { hz: 4300, width: 250 },
  { hz: 5400, width: 320 }, { hz: 6600, width: 450 }, { hz: 7900, width: 600 },
];
/** «α» of a man who chants, from averages over many chanters. Called Athos, but nobody in particular. */
const ATHOS: Singer = {
  formants: [{ hz: 560, width: 75 }, { hz: 1020, width: 90 }, ...THROAT],
  at: 131, opening: 0.25, leaning: 220, softness: 1.1, breath: 0.03, vibratoCents: 18, vibratoHz: 5.2, agility: 48,
};
/** «ου», softer, to stay behind the melody. */
const MAN_ISON: Singer = {
  formants: [{ hz: 340, width: 70 }, { hz: 760, width: 90 }, ...THROAT],
  at: 131, opening: 0.1, leaning: 220, softness: 1.5, breath: 0.03, vibratoCents: 5, vibratoHz: 4.9, agility: 48,
};
/** «α» of a woman, from averages over altos: a shorter throat, and above it a gentler ring than a man's. */
const WOMAN: Singer = {
  formants: [
    { hz: 800, width: 90 }, { hz: 1180, width: 110 }, { hz: 2850, width: 190 }, { hz: 3500, width: 220 }, { hz: 4100, width: 300 },
    { hz: 5200, width: 380 }, { hz: 6500, width: 500 }, { hz: 7900, width: 650 },
  ],
  at: 262, opening: 0.2, leaning: 340, softness: 1.35, breath: 0.035, vibratoCents: 17, vibratoHz: 5.5, agility: 48,
};
/** Another man: `size` is the length of the throat against the first. */
const manOf = (size: number, softness: number, vibratoHz: number): Singer => ({
  ...ATHOS, formants: ATHOS.formants.map(({ hz, width }) => ({ hz: hz / size, width })), softness, vibratoHz, vibratoCents: 13,
});

/** A young lead chanter: a shorter throat with a stronger ring, brighter folds, quicker steps. Nobody in particular. */
const PETROS: Singer = {
  ...manOf(0.9, 0.8, 5.8),
  formants: manOf(0.9, 0.8, 5.8).formants.map((f, i) => (i > 1 && i < 5 ? { ...f, width: 0.75 * f.width } : f)),
  breath: 0.018, vibratoCents: 15, agility: 60,
};

/** A real chanter, who gave a recording of their voice for this. Only these numbers come from it. */
const MAN: Singer = {
  formants: [
    { hz: 580, width: 130 }, { hz: 1225, width: 130 }, { hz: 2680, width: 250 }, { hz: 3055, width: 100 }, { hz: 4200, width: 450 },
    { hz: 5400, width: 365 }, { hz: 6600, width: 360 }, { hz: 7500, width: 250 },
  ],
  at: 245, opening: 0.2, leaning: 210, softness: 0.85, breath: 0.05, vibratoCents: 34, vibratoHz: 5.6, agility: 60,
};

/** The choir: each man a little off the note, by cents. */
const MEN = [
  { singer: manOf(1, 1.15, 5.2), cents: 0 }, { singer: manOf(1.05, 1.3, 4.8), cents: -6 }, { singer: manOf(0.95, 1.05, 5.6), cents: 5 },
  { singer: manOf(1.02, 1.45, 5), cents: 3 }, { singer: manOf(0.98, 1.2, 5.4), cents: -4 }, { singer: manOf(1.08, 1.35, 4.7), cents: 2 },
];
/** How early or late a singer of the choir may be, in seconds. */
const APART = 0.014;
/** The men who hold the ίσον are never quite together. */
const ISON_CENTS = [0, -4, 4];

const VIOLIN: Bowed = {
  vibratoCents: 11, tilt: 0.8, floor: 0.12, glide: 0.018,
  resonances: [
    { hz: 285, width: 60, gain: 0.7 }, { hz: 470, width: 90, gain: 1 }, { hz: 1000, width: 350, gain: 0.6 }, { hz: 2600, width: 900, gain: 0.7 },
  ],
};
/** Steady and exact. */
const TONE: Bowed = { vibratoCents: 0, tilt: 2, floor: 1, resonances: [], glide: 0.004 };

/** The κανονάκι has three strings for each note, in a box with windows of skin. */
const KANONAKI: Plucked = {
  course: [0, -0.8, 0.8], place: 0.13, rings: 3.2, damped: 0.8, dullness: 0.11, octave: 0.22,
  body: [{ hz: 290, width: 70, gain: 0.7 }, { hz: 520, width: 110, gain: 0.8 }, { hz: 1150, width: 260, gain: 0.5 }, { hz: 2600, width: 700, gain: 0.8 }],
};

export const INSTRUMENTS = {
  choir: { label: { el: 'Χορός', en: 'Choir' }, play: (melody) => singTogether(melody, MEN, 0.3, APART) },
  man: { label: { el: 'Άνδρας', en: 'Man' }, play: (melody) => sing(melody, MAN, 0.3) },
  athos: { label: { el: 'Άθως', en: 'Athos' }, play: (melody) => sing(melody, ATHOS, 0.3) },
  petros: { label: { el: 'Πέτρος', en: 'Petros' }, play: (melody) => sing(melody, PETROS, 0.3) },
  /** Sounds an octave above the men, as when women sing the same melody. */
  woman: { label: { el: 'Γυναίκα', en: 'Woman' }, octave: 2, play: (melody) => sing(melody, WOMAN, 0.3) },
  /** Sounds an octave above the men. */
  violin: { label: { el: 'Βιολί', en: 'Violin' }, octave: 2, play: (melody) => bow(melody, VIOLIN, 0.3) },
  /** Sounds an octave above the men, with the men's octave softly below it. */
  kanonaki: { label: { el: 'Κανονάκι', en: 'Kanonaki' }, octave: 2, play: (melody, beat) => pluck(melody, KANONAKI, 1.1, beat) },
  /** For measuring. */
  tone: { dry: true, play: (melody) => bow(melody, TONE, 0.3) },
} satisfies Record<string, Instrument>;
export type InstrumentName = keyof typeof INSTRUMENTS;

/** The ίσον, behind every instrument. */
export const holdIson = (held: Segment[]): Sounder[] =>
  ISON_CENTS.map((cents, i) => sing(held, MAN_ISON, 0.07, { cents, seed: 40 + i }));
