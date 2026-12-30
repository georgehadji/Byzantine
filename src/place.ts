// Where the user is in a melody. Every way to get somewhere goes through `move`, which makes the next place out of
// the last one and changes nothing itself; what sounds and what is drawn follow from the place.
import type { Performance } from './engine.ts';
import type { Score } from './neumes.ts';
import { phrases } from './turns.ts';

/** A melody with its phrases, in beats. */
export interface Course { played: Performance; phrases: [number, number][] }
export interface Place {
  /** The note that is lit; -1 for none. */
  lit: number;
  /** The note the next playing starts from; -1 for the beginning. */
  from: number;
  /** The notes to repeat instead of a phrase, first and last. */
  stretch?: [number, number];
}
export const START: Place = { lit: -1, from: -1 };

export type Move =
  /** The sound, or a finger on the line of time, is at this note. */
  | { to: 'heard'; note: number }
  /** The user chose this note. */
  | { to: 'note'; note: number }
  | { to: 'beginning' }
  | { to: 'phrase'; way: 1 | -1; playing: boolean }
  /** Repeat from this note on, or up to it. */
  | { to: 'repeat'; since: number } | { to: 'repeat'; until: number }
  /** Nothing is marked to be repeated any more. */
  | { to: 'whole' }
  /** The sound ended; or it ended here, to go on from here. */
  | { to: 'rest' } | { to: 'rest here' };

/** Within this time of its start, «Πίσω» goes to the phrase before. */
const JUST_BEGUN = 1.5;

export const courseOf = (score: Score, played: Performance): Course => ({ played, phrases: phrases(score, played) });
export const beatOf = ({ played: { melody } }: Course, note: number) => melody[note]?.startBeat ?? 0;
export const noteAt = ({ played: { melody } }: Course, beat: number) => melody.findLastIndex((n) => n.startBeat <= beat + 1e-9);
const endOf = (course: Course, note: number) => course.played.melody[note + 1]?.startBeat ?? course.played.beats;
const phraseAt = ({ phrases: all }: Course, beat: number) => all.findLastIndex(([start]) => start <= beat + 1e-9);

/** A stretch in beats. */
export const beatsOf = (course: Course, [first, last]: [number, number]): [number, number] => [beatOf(course, first), endOf(course, last)];

/** What is repeated from here, in beats: the marked stretch, or else the phrase. */
export function repeated(course: Course, { lit, from, stretch }: Place): [number, number] {
  return stretch ? beatsOf(course, stretch) : course.phrases[phraseAt(course, beatOf(course, lit < 0 ? from : lit))] ?? [0, 0];
}

/** The same place if there is nowhere to go. */
export function move(place: Place, to: Move, course: Course): Place {
  const { lit, from, stretch } = place;
  /** To choose a note outside the stretch gives the stretch up. */
  const at = (note: number): Place => ({ lit: note, from: note, stretch: stretch && note >= stretch[0] && note <= stretch[1] ? stretch : undefined });
  switch (to.to) {
    case 'heard': return { ...place, lit: to.note };
    case 'note': return at(to.note);
    case 'beginning': return { ...at(0), ...START };
    case 'phrase': {
      const beat = beatOf(course, lit), here = phraseAt(course, beat);
      const into = ((beat - course.phrases[here][0]) * 60) / course.played.tempo;
      const back = into > (to.playing ? JUST_BEGUN : 0) ? here : here - 1;
      const next = course.phrases[to.way > 0 ? here + 1 : Math.max(0, back)];
      return next ? at(noteAt(course, next[0])) : place;
    }
    case 'repeat': {
      const [start, end] = course.phrases[phraseAt(course, beatOf(course, 'since' in to ? to.since : to.until))];
      const marked: [number, number] = 'since' in to
        ? [to.since, stretch && stretch[1] >= to.since ? stretch[1] : noteAt(course, end - 1e-6)]
        : [stretch && stretch[0] <= to.until ? stretch[0] : noteAt(course, start), to.until];
      return { lit: marked[0], from: marked[0], stretch: marked };
    }
    case 'whole': return { ...place, stretch: undefined };
    case 'rest': return { ...place, lit: from };
    case 'rest here': return { ...place, from: lit };
  }
}
