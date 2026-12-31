// What a school of theory has to provide. The schools themselves are in src/theories/.
import { NOTE_NAMES, OCTAVE, mod7 } from './notes.ts';
import type { Label } from './label.ts';
import type { NoteName, Style } from './notes.ts';

/** The kind of φθορές and μαρτυρίες a scale is written with. */
export type Family = 'diatonic' | 'soft' | 'hard' | 'enharmonic';

/** Seven intervals in μόρια starting at `from`; the pattern repeats at the octave. */
export interface Scale {
  /** Shown to the user. */
  label: Label;
  from: NoteName;
  steps: number[];
  /** The signs it is written with. */
  signs: Family;
}

export interface Chroa {
  label: Label;
  /** The note it usually stands on; the practice exercises put it there. */
  on: NoteName;
  /** Offsets in μόρια from the note that carries the sign, keyed by steps from it. */
  moved: Record<string, number>;
}

/** How a sign of quality changes the singing of its note. */
export interface Quality {
  /** How much stronger, in decibels. */
  force?: number;
  /** Over how many of the notes that follow the force dies away. */
  fade?: number;
  /** A quick wave of the voice towards the note above. */
  wave?: Wave;
  /** Whether the next note follows without a new start. `next` is its distance in steps. */
  joins?: (beats: number, next: number) => boolean;
}
export interface Wave {
  /** How often it touches. */
  touches: number;
  /** How far it goes, as a share of the interval to the note above. */
  reach: number;
  /** How much flatter than that, in μόρια. */
  flatter: number;
}

export interface Theory {
  /** How a rule of the school is cited, before its paragraph. */
  label: Label;
  /** What the settings say of it. */
  about: Label;
  scales: Record<string, Scale>;
  /** The scale that fixes the pitch of every mode's base. */
  baseScale: string;
  chroai: Record<string, Chroa>;
  /** By the sign's name in a score. A sign that is missing here is not heard. */
  qualities: Record<string, Quality>;
  /** Modes 1-4 are the authentic ones, 5-8 are πλ. Α΄, πλ. Β΄, Βαρύς and πλ. Δ΄. */
  modes: Record<number, Record<Style, Mode>>;
  /** The melodies of an ἦχος that have another scale or base than its others in the same style, by ἦχος and by a name for a score's `branch:`. */
  branches: Record<number, Record<string, Branch>>;
  /** The ἦχος that a φθορά leads to, by its scale and note, in a melody of this style. */
  ledTo: (phthora: { scale: string; note: string }, style: Style) => Mode | undefined;
}

export interface Mode {
  /** The base, by its written name. */
  base: string;
  /** A name from the theory's `scales`. */
  scale: string;
  /** Name the base takes when the τροχός or a transposition renames it. */
  baseNamed?: string;
  /** First matching rule for a note wins. */
  attractions: Attraction[];
}

export interface Branch {
  label: Label;
  modes: Partial<Record<Style, Mode>>;
}

/** What a melody belongs to: its ἦχος, its style, and the branch of the ἦχος if it is of one. */
export interface Place { mode: number; style: Style; branch?: string }

/** The base, scale and έλξεις of a melody. */
export function modeOf({ modes, branches }: Theory, { mode, style, branch }: Place): Mode {
  if (branch === undefined) return modes[mode][style];
  const found = Object.hasOwn(branches[mode] ?? {}, branch) ? branches[mode][branch].modes[style] : undefined;
  if (!found) throw new Error(`This theory has no ${style} branch "${branch}" of mode ${mode}`);
  return found;
}

/** What an attraction rule may look at. "Next" and "previous" skip repeats of the same note. */
export interface MelodicContext {
  step: number;
  previous?: number;
  next?: number;
  /** Highest step of the phrase. */
  phraseMax: number;
  /** The note the phrase spends most time on. */
  phraseDwell: number;
  /** The note the phrase ends on. */
  phraseEnd: number;
}

export interface Attraction {
  note: NoteName;
  moria: number;
  when: (c: MelodicContext) => boolean;
  source: string;
}

/** Distance in μόρια from the scale's own first note to `step`. */
function rawMoria({ from, steps }: Scale, step: number): number {
  const rel = step - NOTE_NAMES.indexOf(from);
  const within = steps.slice(0, mod7(rel)).reduce((a, b) => a + b, 0);
  return Math.floor(rel / 7) * OCTAVE + within;
}

export const interval = (scale: Scale, low: number, high: number) => rawMoria(scale, high) - rawMoria(scale, low);

/** The pitch of a step above the middle Νη where no sign has moved it. */
export const truePitch = ({ scales, baseScale }: Theory, step: number) => interval(scales[baseScale], 0, step);

// The usual conditions for an έλξη.
export const always = () => true;
export const rising = (c: MelodicContext) => c.next !== undefined && c.next > c.step;
export const falling = (c: MelodicContext) => c.next !== undefined && c.next < c.step;
export const isPeak = (c: MelodicContext) => c.phraseMax <= c.step;
export const dwellsOn = (note: NoteName) => (c: MelodicContext) => NOTE_NAMES[mod7(c.phraseDwell)] === note;
export const endsOn = (step: number) => (c: MelodicContext) => c.phraseEnd === step;
export const beside = (note: NoteName) => (c: MelodicContext) =>
  [c.previous, c.next].some((s) => s !== undefined && NOTE_NAMES[mod7(s)] === note && Math.abs(s - c.step) === 1);

export const rule = (note: NoteName, moria: number, when: Attraction['when'], source: string): Attraction =>
  ({ note, moria, when, source });
