// Practice: which stretch of a melody sounds when. Repeats a phrase, or leaves room for the singer to answer.
import type { HeldNote, Performance } from './engine.ts';
import type { Score } from './neumes.ts';

/** One stretch of the melody, in beats from its start. */
export interface Turn {
  from: number;
  to: number;
  /** Only the ίσον sounds; the singer sings the melody. */
  yours?: boolean;
  /** Only taps, to give the time before the melody starts. */
  count?: boolean;
  /** Beats for breath afterwards. */
  breath: number;
  /** Its share of the speed. */
  pace: number;
}
export interface Practice {
  repeat?: boolean;
  answer?: boolean;
  /** What to repeat, in beats. Without it, the phrase. */
  stretch?: [number, number];
  /** Repeat slowly at first, a little faster each time. */
  ramp?: boolean;
  /** Tap one bar before the start. */
  countIn?: boolean;
}

/** Often enough to learn a phrase, and still an end if the phone is forgotten. */
const REPEATS = 100;
const BREATH_SECONDS = 0.8;
/** Whole beats that leave time for a breath. */
export const breathAt = (tempo: number) => Math.max(1, Math.round((BREATH_SECONDS * tempo) / 60));
/** The taps before the start. */
export const COUNT = 4;
/** The first round of a ramp, as a share of the speed, and how much faster each next one is. */
export const RAMP_FROM = 0.6;
const RAMP_STEP = 0.1;

/** Phrases to practise, as pairs of beats: they end at a μαρτυρία or at a comma or full stop in the words. */
export function phrases(score: Score, { melody, beats }: Performance): [number, number][] {
  const starts = [0];
  let over: 'maybe' | 'surely' | undefined;
  for (const sign of score.written) {
    if (sign.kind === 'martyria') { over = 'surely'; continue; }
    if (!sign.count) continue;
    // A syllable that is still held belongs to its phrase.
    if (over === 'surely' || (over && sign.syllable)) {
      starts.push(melody[sign.first].startBeat);
      over = undefined;
    }
    if (/[,.;:·!]$/.test(sign.syllable ?? '')) over = 'maybe';
  }
  return starts.map((from, i) => [from, starts[i + 1] ?? beats]);
}

/** What to play from a beat on. */
export function turns(score: Score, played: Performance, from: number, { repeat, answer, stretch, ramp, countIn }: Practice): Turn[] {
  const count: Turn[] = countIn ? [{ from, to: from, breath: COUNT, pace: 1, count: true }] : [];
  if (!repeat && !answer) return [...count, { from, to: played.beats, breath: 0, pace: 1 }];
  const breath = breathAt(played.tempo);
  const rest = phrases(score, played).filter(([, to]) => to > from);
  const round = (pace: number) => (repeat ? [stretch ?? rest[0]] : rest).flatMap(([start, to]): Turn[] => {
    const turn = { from: start, to, breath, pace };
    return answer ? [turn, { ...turn, yours: true }] : [turn];
  });
  const rounds = repeat ? Array.from({ length: REPEATS }, (_, i) => round(ramp ? Math.min(1, RAMP_FROM + RAMP_STEP * i) : 1)).flat() : round(1);
  // The count gives the time of the first round.
  return [...count.map((turn) => ({ ...turn, from: rounds[0].from, to: rounds[0].from, pace: rounds[0].pace })), ...rounds];
}

const lasts = ({ from, to, breath, pace }: Turn) => (to - from + breath) / pace;

/** A performance with the beats that are tapped, if any. */
export interface Arrangement extends Performance { taps: number[] }

/** The turns one after another, as a performance of its own. `beat` taps every beat. */
export function arrange(played: Performance, list: Turn[], beat = false): Arrangement {
  const melody: Performance['melody'] = [], ison: HeldNote[] = [], taps: number[] = [];
  let at = 0;
  for (const turn of list) {
    const { from, to, yours, breath, pace, count } = turn;
    const place = (b: number) => at + (b - from) / pace;
    if (!yours) {
      for (const n of played.melody) if (n.startBeat >= from && n.startBeat < to) melody.push({ ...n, startBeat: place(n.startBeat), beats: n.beats / pace });
    }
    for (const n of played.ison) {
      const start = Math.max(n.startBeat, from), end = Math.min(n.startBeat + n.beats, to);
      if (start < end) ison.push({ ...n, startBeat: place(start), beats: (end - start + (end === to ? breath : 0)) / pace });
    }
    if (count) for (let b = 0; b < breath; b++) taps.push(place(from + b));
    else if (beat) for (let b = Math.ceil(from); b < to; b++) taps.push(place(b));
    at += lasts(turn);
  }
  return { ...played, beats: at, melody, ison, taps };
}

/** Where the written melody stands at a beat of the arrangement. `count` is the tap that is sounding before the start. */
export function placeAt(list: Turn[], beat: number): { beat: number; yours: boolean; count?: number } | undefined {
  let at = 0;
  for (const turn of list) {
    const { from, to, yours = false, count, pace } = turn;
    if (beat < at + lasts(turn)) {
      const inside = Math.max(0, beat - at) * pace;
      if (count) return { beat: from, yours, count: Math.floor(inside) + 1 };
      return { beat: Math.min(from + inside, to - 1e-6), yours };
    }
    at += lasts(turn);
  }
  return undefined;
}
