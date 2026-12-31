// Turns a parsed score into notes with exact pitch and time.
import { OCTAVE, noteName, parseNote } from './notes.ts';
import { interval, modeOf, truePitch } from './theory.ts';
import type { Attraction, Family, MelodicContext, Mode, Place, Scale, Theory } from './theory.ts';
import { DEFAULT_THEORY, THEORIES } from './theories/index.ts';
import type { TheoryName } from './theories/index.ts';
import { ALONG, BEAT } from './neumes.ts';
import type { Phthora, Score, WrittenNote } from './neumes.ts';

export interface PlayedNote {
  /** The note's name; under a φθορά, the name the φθορά gives it. */
  name: string;
  /** Final pitch in μόρια above the middle Νη. */
  moria: number;
  /** How much of that is an automatic έλξη, and the paragraph it comes from. */
  attraction: number;
  attractionSource?: string;
  accidental: number;
  startBeat: number;
  beats: number;
  expression: string[];
  /** How much stronger it is sung than a plain note, in decibels. */
  force: number;
  /** A wave of the voice that touches a point so many μόρια higher. */
  wave?: { touches: number; moria: number };
  /** Follows the note before without a new start. */
  joined?: boolean;
}
export interface HeldNote { name: string; moria: number; startBeat: number; beats: number }
/** Where the melody stands at a μαρτυρία: the note as it is written, the name it has in the scale that acts there, and that scale. */
export interface Station { name: string; called: string; scale: Scale }
export interface Performance {
  title: string;
  /** The school it follows, so that whoever explains the melody asks the same one. */
  theory: TheoryName;
  tempo: number;
  beats: number;
  melody: PlayedNote[];
  ison: HeldNote[];
  /** The note the melody starts from, then one station for each μαρτυρία. */
  stations: Station[];
}
export interface Options {
  /** Apply the έλξεις of the ἦχος and of the φθορές. On by default; signs written in the score always apply. */
  attractions?: boolean;
  /** Multiplies the written tempo. The pitches stay as they are. */
  speed?: number;
  /** Sing the signs of quality. On by default. */
  qualities?: boolean;
  /** The school of theory to follow. */
  theory?: TheoryName;
}

/** A scale laid over the melody: written step + shift = the name the note now has. */
interface Tuning {
  scale: Scale;
  shift: number;
  anchorStep: number;
  anchorMoria: number;
  /** Notes moved by a χρόα, by written step. */
  moved: Map<number, number>;
  /** The έλξεις that act in it, by the names it gives. */
  attractions: Attraction[];
}

const pitchIn = (t: Tuning, step: number) =>
  t.moved.get(step) ?? t.anchorMoria + interval(t.scale, t.anchorStep + t.shift, step + t.shift);

/** The named step nearest to `step` that carries the φθορά's note name. */
function nearestNamed(step: number, note: string): number {
  const named = parseNote(note);
  return named + 7 * Math.round((step - named) / 7);
}

function lookUp<T>(table: Record<string, T>, name: string, what: string): T {
  if (!Object.hasOwn(table, name)) throw new Error(`This theory has no ${what} "${name}"`);
  return table[name];
}

/**
 * Scales whose notes have one place each. A φθορά of theirs that leaves a note its own name puts it there (Ζω stands
 * lower in the enharmonic scale, and Κε does not move), and so does one that leads out of a chromatic scale.
 */
const SETTLED = new Set<Family>(['diatonic', 'enharmonic']);

function retune(theory: Theory, melody: Place, current: Tuning, home: Tuning, phthora: Phthora, step: number): Tuning {
  if (phthora.kind === 'home') return home;
  const anchorMoria = pitchIn(current, step);
  if (phthora.kind === 'chroa') {
    const moved = new Map<number, number>();
    for (const [offset, moria] of Object.entries(lookUp(theory.chroai, phthora.chroa, 'chroa').moved)) {
      moved.set(step + Number(offset), anchorMoria + moria);
    }
    return { ...current, moved, attractions: [] }; // the χρόα itself says where the notes around it stand
  }
  const own = modeOf(theory, melody), shift = nearestNamed(step, phthora.note) - step;
  // A φθορά that gives a note back its own name undoes the ones before it: the melody is at home again, at its true pitch.
  if (phthora.scale === own.scale && shift === home.shift) return { ...home }; // a copy, since the notes now go by the names it gives
  const scale = lookUp(theory.scales, phthora.scale, 'scale');
  const settled = SETTLED.has(scale.signs) && (shift === 0 || (current !== home && !SETTLED.has(current.scale.signs)));
  // §120: the note keeps its pitch, takes the φθορά's name, and the intervals around it change.
  return {
    scale,
    shift,
    anchorStep: step,
    anchorMoria: !settled ? anchorMoria : shift ? truePitch(theory, step) : interval(scale, 0, step),
    moved: new Map(),
    // §118: a φθορά of the ἦχος's own scale only moves its base, as in §111; any other leads to another ἦχος, with its έλξεις.
    attractions: (phthora.scale === own.scale ? own : theory.ledTo(phthora, melody.style))?.attractions ?? [],
  };
}

const FOURTH = 3, FIFTH = 4; // steps

/**
 * Which note of its neume a φθορά stands on, as a place in the `steps` of its notes. It is drawn over the whole neume,
 * but it carries the name of its note: ὀλίγον with κεντήματα, Κε and Ζω, has the φθορά of Κε on Κε. Where it gives
 * its note a new name, that is as a rule the name of a note a fourth or a fifth away.
 */
function placeOf(phthora: Phthora, steps: number[], shift: number): number {
  const last = steps.length - 1;
  if (phthora.kind !== 'scale') return last;
  const called = (...by: number[]) => steps.findLastIndex((step) => by.some((up) => nearestNamed(step + up, phthora.note) === step + up));
  return [called(0), called(shift), called(FOURTH, FIFTH)].find((place) => place >= 0) ?? last;
}

/** Works the signs of quality into the notes. */
function colour(theory: Theory, melody: PlayedNote[], above: (i: number) => number, step: (i: number) => number) {
  melody.forEach((note, i) => {
    for (const sign of note.expression) {
      const { force = 0, fade = 0, wave, joins } = theory.qualities[sign] ?? {};
      for (let k = 0; k <= fade && melody[i + k]; k++) {
        melody[i + k].force = Math.max(melody[i + k].force, force * (1 - k / (fade + 1)));
      }
      if (wave) note.wave = { touches: wave.touches, moria: (above(i) - note.moria) * wave.reach - wave.flatter };
      const next = melody[i + 1];
      if (next && joins?.(note.beats, step(i + 1) - step(i))) next.joined = true;
    }
  });
}

export const hertz = (moria: number, niHz: number) => niHz * 2 ** (moria / OCTAVE);

/** A written note with where the melody stands on it. */
interface Placed { written: WrittenNote; step: number; tuning: Tuning; start: number }
interface IsonChange {
  tick: number;
  name: string;
  step: number;
  moria: number;
  /** Which note the drone sings along with. It takes the pitch the melody gives that note in the end, with its έλξη. */
  sung?: number;
}
interface Walked { notes: Placed[]; stations: Station[]; isonChanges: IsonChange[]; ticks: number }

/** The scale of the ἦχος, laid so that its base has the pitch the school gives it. */
function homeOf(theory: Theory, mode: Mode): Tuning {
  const base = parseNote(mode.base);
  return {
    scale: theory.scales[mode.scale],
    shift: (mode.baseNamed ? parseNote(mode.baseNamed) : base) - base,
    anchorStep: base,
    anchorMoria: truePitch(theory, base),
    moved: new Map(),
    attractions: mode.attractions,
  };
}

/** First pass: follows the neumes from note to note. Finds steps, tunings and times, and checks every μαρτυρία. */
function walk(theory: Theory, score: Score, home: Tuning): Walked {
  let step = score.start ? parseNote(score.start) : home.anchorStep;
  let tuning = home;
  let ticks = 0;
  const notes: Placed[] = [];
  const stationOf = (name: string): Station => ({ name, called: noteName(step + tuning.shift), scale: tuning.scale });
  const stations = [stationOf(noteName(step))];
  const isonChanges: IsonChange[] = [{ tick: 0, name: noteName(home.anchorStep), step: home.anchorStep, moria: home.anchorMoria }];
  /** What a φθορά adds to the written step to get the name it gives. */
  const renamed = () => (tuning === home ? 0 : tuning.shift);
  /** Whether the drone sings the melody. */
  let along = false;
  const drone = (name: string, step: number, sung?: number) => {
    if (isonChanges.at(-1)!.tick === ticks) isonChanges.pop();
    isonChanges.push({ tick: ticks, name, step, moria: pitchIn(tuning, step), sung });
  };
  /** The φθορά of the neume that is being sung, and how many notes are left before the one it stands on. */
  let ahead: { phthora: Phthora; notes: number } | undefined;
  for (const [i, item] of score.items.entries()) {
    if (item.kind === 'martyria') {
      const named = parseNote(item.note);
      if (item.anew) {
        tuning = home;
        const last = isonChanges.at(-1)!;
        drone(last.name, last.step); // the φθορά before the verse held the drone too
      }
      if (item.sets) step = named - renamed();
      const here = step + renamed();
      // Under a φθορά the books write either the name it gives or the note's own name.
      if (named === here || named === step) stations.push(stationOf(item.note));
      else throw new Error(`After note ${notes.length} the score says [${item.note}] but the neumes lead to ${noteName(here)}`);
    } else if (item.kind === 'ison') {
      along = item.note === ALONG;
      if (!along) drone(item.note, parseNote(item.note) - renamed());
    } else {
      if (item.kind === 'note') {
        step += item.move;
        if (item.phthora) {
          const { among, ...phthora } = item.phthora;
          const steps = [step];
          for (const next of score.items.slice(i + 1, i + among)) if (next.kind === 'note') steps.push(steps.at(-1)! + next.move);
          ahead = { phthora, notes: placeOf(phthora, steps, renamed()) };
        }
        if (ahead && ahead.notes-- === 0) {
          tuning = retune(theory, score, tuning, home, ahead.phthora, step);
          ahead = undefined;
          const last = isonChanges.at(-1)!;
          // A drone that begins with the φθορά is in its scale; one that began among chromatic notes comes back to its place with the melody.
          if (last.tick === ticks || SETTLED.has(tuning.scale.signs)) drone(last.name, last.step);
        }
        notes.push({ written: item, step, tuning, start: ticks });
        if (along) drone(noteName(step + renamed()), step, notes.length - 1);
      }
      ticks += item.ticks;
    }
  }
  return { notes, stations, isonChanges, ticks };
}

/** Second pass: the έλξη of each note, if one acts. It depends on where the melody goes next and on its phrase. */
function attract(notes: Placed[]): (Attraction | undefined)[] {
  const phrases = new Map<number, { max: number; end: number; time: Map<number, number> }>();
  for (const { written, step } of notes) {
    const phrase = phrases.get(written.phrase) ?? { max: -Infinity, end: step, time: new Map() };
    phrase.max = Math.max(phrase.max, step);
    phrase.end = step;
    phrase.time.set(step, (phrase.time.get(step) ?? 0) + written.ticks);
    phrases.set(written.phrase, phrase);
  }
  /** The nearest note before or after that is not a repeat. */
  const neighbour = (i: number, way: 1 | -1): number | undefined => {
    let at = i + way;
    while (notes[at]?.step === notes[i].step) at += way;
    return notes[at]?.step;
  };
  return notes.map(({ written, step, tuning: { shift, attractions } }, i) => {
    if (written.accidental !== undefined) return undefined; // what is written stands
    const { max, end, time } = phrases.get(written.phrase)!;
    const [dwell] = [...time].reduce((a, b) => (b[1] > a[1] ? b : a));
    const previous = neighbour(i, -1), next = neighbour(i, 1);
    // All by the names that hold for this note.
    const context: MelodicContext = {
      step: step + shift, previous: previous === undefined ? undefined : previous + shift, next: next === undefined ? undefined : next + shift,
      phraseMax: max + shift, phraseDwell: dwell + shift, phraseEnd: end + shift,
    };
    const own = noteName(context.step).replace(/[,']/g, '');
    return attractions.find((rule) => rule.note === own && rule.when(context));
  });
}

function pitched({ written, step, tuning, start }: Placed, home: Tuning, found?: Attraction): PlayedNote {
  const accidental = written.accidental ?? 0, attraction = found?.moria ?? 0;
  return {
    name: noteName(tuning === home ? step : step + tuning.shift),
    moria: pitchIn(tuning, step) + attraction + accidental,
    attraction,
    attractionSource: found?.source,
    accidental,
    startBeat: start / BEAT,
    beats: written.ticks / BEAT,
    expression: written.expression,
    force: 0,
  };
}

/** The drone as it sounds: a change that leaves it at the same pitch is not heard. */
function held(changes: IsonChange[], melody: PlayedNote[], ticks: number): HeldNote[] {
  const heard = changes.map((change) => ({ ...change, moria: change.sung === undefined ? change.moria : melody[change.sung].moria }))
    .filter(({ moria }, i, all) => moria !== all[i - 1]?.moria);
  return heard.map(({ tick, name, moria }, i) => ({ name, moria, startBeat: tick / BEAT, beats: ((heard[i + 1]?.tick ?? ticks) - tick) / BEAT }));
}

export function perform(score: Score, { attractions = true, qualities = true, speed = 1, theory: school = DEFAULT_THEORY }: Options = {}): Performance {
  const theory: Theory = THEORIES[school], mode = modeOf(theory, score);
  const home = homeOf(theory, mode);
  const { notes, stations, isonChanges, ticks } = walk(theory, score, home);
  const moved = attractions && !score.plain ? attract(notes) : [];
  const melody = notes.map((note, i) => pitched(note, home, moved[i]));
  if (qualities) colour(theory, melody, (i) => pitchIn(notes[i].tuning, notes[i].step + 1), (i) => notes[i].step);
  return { title: score.title, theory: school, tempo: score.tempo * speed, beats: ticks / BEAT, melody, ison: held(isonChanges, melody, ticks), stations };
}
