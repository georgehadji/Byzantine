// Turns a parsed score into notes with exact pitch and time.
import { OCTAVE, noteName, parseNote } from './notes.ts';
import { interval } from './theory.ts';
import type { MelodicContext, Scale, Theory } from './theory.ts';
import { THEORIES } from './theories/index.ts';
import type { TheoryName } from './theories/index.ts';
import { BEAT } from './neumes.ts';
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
/** Where the melody stands at a μαρτυρία: the note's name and the scale that names it. */
export interface Station { name: string; scale: Scale }
export interface Performance {
  title: string;
  tempo: number;
  beats: number;
  melody: PlayedNote[];
  ison: HeldNote[];
  /** The note the melody starts from, then one station for each μαρτυρία. */
  stations: Station[];
}
export interface Options {
  /** Apply the mode's έλξεις. On by default; signs written in the score always apply. */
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

function retune(theory: Theory, current: Tuning, home: Tuning, phthora: Phthora, step: number): Tuning {
  if (phthora.kind === 'home') return home;
  const anchorMoria = pitchIn(current, step);
  if (phthora.kind === 'chroa') {
    const moved = new Map<number, number>();
    for (const [offset, moria] of Object.entries(lookUp(theory.chroai, phthora.chroa, 'chroa').moved)) {
      moved.set(step + Number(offset), anchorMoria + moria);
    }
    return { ...current, moved };
  }
  // §120: the note keeps its pitch, takes the φθορά's name, and the intervals around it change.
  return {
    scale: lookUp(theory.scales, phthora.scale, 'scale'),
    shift: nearestNamed(step, phthora.note) - step,
    anchorStep: step,
    anchorMoria,
    moved: new Map(),
  };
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

export function perform(score: Score, { attractions = true, qualities = true, speed = 1, theory: school = 'committee' }: Options = {}): Performance {
  const theory: Theory = THEORIES[school];
  const mode = theory.modes[score.mode][score.style];
  const base = parseNote(mode.base);
  const baseNamed = mode.baseNamed ? parseNote(mode.baseNamed) : base;
  const home: Tuning = {
    scale: theory.scales[mode.scale],
    shift: baseNamed - base,
    anchorStep: base,
    anchorMoria: interval(theory.scales[theory.baseScale], 0, base),
    moved: new Map(),
  };

  // First pass: steps, tunings and times.
  let step = score.start ? parseNote(score.start) : base;
  let tuning = home;
  let ticks = 0;
  const notes: { written: WrittenNote; step: number; tuning: Tuning; start: number }[] = [];
  const stations: Station[] = [{ name: noteName(step), scale: home.scale }];
  const isonChanges = [{ tick: 0, name: noteName(base), moria: pitchIn(home, base) }];
  for (const item of score.items) {
    if (item.kind === 'martyria') {
      if (item.sets) step = parseNote(item.note) - (tuning === home ? 0 : tuning.shift);
      const here = tuning === home ? step : step + tuning.shift;
      // Under a φθορά the books write either the name it gives or the note's own name.
      if (parseNote(item.note) === here) stations.push({ name: item.note, scale: tuning.scale });
      else if (parseNote(item.note) === step) stations.push({ name: item.note, scale: home.scale });
      else {
        throw new Error(`After note ${notes.length} the score says [${item.note}] but the neumes lead to ${noteName(here)}`);
      }
    } else if (item.kind === 'ison') {
      const isonStep = parseNote(item.note) - (tuning === home ? 0 : tuning.shift);
      const moria = pitchIn(tuning, isonStep);
      const last = isonChanges.at(-1)!;
      if (last.tick === ticks) isonChanges.pop();
      isonChanges.push({ tick: ticks, name: item.note, moria });
    } else {
      if (item.kind === 'note') {
        step += item.move;
        if (item.phthora) tuning = retune(theory, tuning, home, item.phthora, step);
        notes.push({ written: item, step, tuning, start: ticks });
      }
      ticks += item.ticks;
    }
  }

  // Second pass: attractions, which depend on where the melody goes next.
  const phrases = new Map<number, { max: number; time: Map<number, number> }>();
  for (const { written, step: s } of notes) {
    const p = phrases.get(written.phrase) ?? { max: -Infinity, time: new Map() };
    p.max = Math.max(p.max, s);
    p.time.set(s, (p.time.get(s) ?? 0) + written.ticks);
    phrases.set(written.phrase, p);
  }
  /** The nearest note before or after that is not a repeat. */
  const neighbour = (i: number, way: 1 | -1) => {
    let at = i + way;
    while (notes[at]?.step === notes[i].step) at += way;
    return notes[at];
  };
  const melody = notes.map(({ written, step: s, tuning: t, start }, i): PlayedNote => {
    let found;
    // The book gives έλξεις per mode, so none are guessed while a φθορά or χρόα is in force.
    if (attractions && t === home && written.accidental === undefined) {
      const phrase = phrases.get(written.phrase)!;
      const dwell = [...phrase.time].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
      const context: MelodicContext = {
        step: s + t.shift,
        previous: named(neighbour(i, -1)?.step, t),
        next: named(neighbour(i, 1)?.step, t),
        phraseMax: phrase.max + t.shift,
        phraseDwell: dwell + t.shift,
      };
      const own = noteName(context.step).replace(/[,']/g, '');
      found = mode.attractions.find((r) => r.note === own && r.when(context));
    }
    const accidental = written.accidental ?? 0;
    const attraction = found?.moria ?? 0;
    return {
      name: noteName(t === home ? s : s + t.shift),
      moria: pitchIn(t, s) + attraction + accidental,
      attraction,
      attractionSource: found?.source,
      accidental,
      startBeat: start / BEAT,
      beats: written.ticks / BEAT,
      expression: written.expression,
      force: 0,
    };
  });
  if (qualities) colour(theory, melody, (i) => pitchIn(notes[i].tuning, notes[i].step + 1), (i) => notes[i].step);

  const ison = isonChanges.map((c, i): HeldNote => ({
    name: c.name,
    moria: c.moria,
    startBeat: c.tick / BEAT,
    beats: ((isonChanges[i + 1]?.tick ?? ticks) - c.tick) / BEAT,
  }));
  return { title: score.title, tempo: score.tempo * speed, beats: ticks / BEAT, melody, ison, stations };
}

const named = (step: number | undefined, t: Tuning) => (step === undefined ? undefined : step + t.shift);
