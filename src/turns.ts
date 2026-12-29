// Practice: which stretch of a melody sounds when. Repeats a phrase, or leaves room for the singer to answer.
import type { HeldNote, Performance } from './engine.ts';
import type { Score } from './neumes.ts';

/** One stretch of the melody, in beats from its start. */
export interface Turn {
  from: number;
  to: number;
  /** Only the ίσον sounds; the singer sings the melody. */
  yours?: boolean;
  /** Beats for breath afterwards. */
  breath: number;
}
export interface Practice { repeat?: boolean; answer?: boolean }

/** Often enough to learn a phrase, and still an end if the phone is forgotten. */
const REPEATS = 100;
const BREATH_SECONDS = 0.8;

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
export function turns(score: Score, played: Performance, from: number, { repeat, answer }: Practice): Turn[] {
  if (!repeat && !answer) return [{ from, to: played.beats, breath: 0 }];
  const breath = Math.max(1, Math.round((BREATH_SECONDS * played.tempo) / 60));
  const rest = phrases(score, played).filter(([, to]) => to > from);
  const round = (repeat ? rest.slice(0, 1) : rest).flatMap(([start, to]): Turn[] => {
    const turn = { from: start, to, breath };
    return answer ? [turn, { ...turn, yours: true }] : [turn];
  });
  return repeat ? Array(REPEATS).fill(round).flat() : round;
}

/** The turns one after another, as a performance of its own. */
export function arrange(played: Performance, list: Turn[]): Performance {
  const melody: Performance['melody'] = [], ison: HeldNote[] = [];
  let at = 0;
  for (const { from, to, yours, breath } of list) {
    const shift = at - from;
    if (!yours) {
      for (const n of played.melody) if (n.startBeat >= from && n.startBeat < to) melody.push({ ...n, startBeat: n.startBeat + shift });
    }
    for (const n of played.ison) {
      const start = Math.max(n.startBeat, from), end = Math.min(n.startBeat + n.beats, to);
      if (start < end) ison.push({ ...n, startBeat: start + shift, beats: end - start + (end === to ? breath : 0) });
    }
    at += to - from + breath;
  }
  return { ...played, beats: at, melody, ison };
}

/** Where the written melody stands at a beat of the arrangement. */
export function placeAt(list: Turn[], beat: number): { beat: number; yours: boolean } | undefined {
  let at = 0;
  for (const { from, to, yours = false, breath } of list) {
    if (beat < at + to - from + breath) return { beat: Math.min(from + Math.max(0, beat - at), to - 1e-6), yours };
    at += to - from + breath;
  }
  return undefined;
}
