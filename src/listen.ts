// Compares what the singer sings with what is written. A voice may sing in any octave.
import type { Performance, PlayedNote } from './engine.ts';
import { OCTAVE } from './notes.ts';

/** One reading of the voice: when, in beats of the written melody, and how high, in μόρια above the middle Νη. */
export interface Heard { beat: number; moria: number }
export type Verdict = 'reached' | 'near' | 'missed' | 'silent';
export interface Judged {
  note: number;
  verdict: Verdict;
  /** How much too high, in μόρια; below zero too low. */
  off: number;
}

/** Within these many μόρια of the note. One μόριον is 17 cents, and a trained voice wavers by about one. */
const REACHED = 2, NEAR = 4;
/** The voice needs this share of a note to arrive at it, and leaves it a little early. */
const ARRIVE = 0.3, LEAVE = 0.1;
/** Fewer readings than this do not tell. */
const ENOUGH = 3;

/** The distance to the nearest octave of a note. */
export const offBy = (sung: number, written: number) => sung - written - OCTAVE * Math.round((sung - written) / OCTAVE);

const median = (values: number[]) => values.toSorted((a, b) => a - b)[values.length >> 1];

export function judge(note: number, { startBeat, beats, moria }: PlayedNote, heard: Heard[]): Judged {
  const from = startBeat + beats * ARRIVE, to = startBeat + beats * (1 - LEAVE);
  const inside = heard.filter(({ beat }) => beat >= from && beat < to).map((h) => offBy(h.moria, moria));
  if (inside.length < ENOUGH) return { note, verdict: 'silent', off: 0 };
  const off = Math.round(median(inside));
  const size = Math.abs(off);
  return { note, off, verdict: size <= REACHED ? 'reached' : size <= NEAR ? 'near' : 'missed' };
}

/** A pitch in μόρια above the middle Νη. */
export const moriaOf = (hz: number, niHz: number) => OCTAVE * Math.log2(hz / niHz);

/** What one moment of the singer's turn tells. */
export interface Moment {
  /** The first moment of a turn. */
  begins: boolean;
  /** The notes that are over, with how each was reached. */
  judged: Judged[];
  /** How far the voice is from the note now; nothing while it is silent or still on its way. */
  off?: number;
}
export interface Result { judged: Judged[]; right: number; all: number }

/** Listens through the turns of one playing: each moment goes in, what it shows comes out. */
export function listenTo({ melody }: Performance, niHz: number) {
  let heard: Heard[] = [], next = -1, last = -1, right = 0, all = 0;
  const judgeUpTo = (beat: number) => {
    const judged: Judged[] = [];
    for (; next >= 0 && next <= last && melody[next].startBeat + melody[next].beats <= beat; next++) judged.push(judge(next, melody[next], heard));
    all += judged.length;
    right += judged.filter(({ verdict }) => verdict === 'reached').length;
    return judged;
  };
  return {
    /** The singer's turn, at a beat inside this note. Without a pitch the voice is silent. */
    hear(note: number, beat: number, hz?: number): Moment {
      const begins = next < 0;
      if (begins) {
        next = note;
        heard = [];
        right = all = 0;
      }
      last = note;
      if (hz) heard.push({ beat, moria: moriaOf(hz, niHz) });
      const { startBeat, beats, moria } = melody[note], judged = judgeUpTo(beat);
      const arrived = hz && beat >= startBeat + beats / 4;
      return { begins, judged, ...(arrived ? { off: Math.round(offBy(moriaOf(hz, niHz), moria)) } : {}) };
    },
    /** The singer's turn is over. The result is given once. */
    end(): Result | undefined {
      if (next < 0) return undefined;
      const judged = judgeUpTo(Infinity);
      next = -1;
      return { judged, right, all };
    },
  };
}
