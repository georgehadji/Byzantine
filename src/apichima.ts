// The ἀπήχημα: which one comes before a hymn, and how the two sound as one.
// Χρύσανθος §308: it ends on the ἴσον that the μαρτυρία of the hymn names.
import type { Performance } from './engine.ts';
import type { Apichima, Before, Size } from './neumes.ts';
import type { Style } from './notes.ts';
import type { Arrangement } from './turns.ts';

const BREATH_SECONDS = 0.8;

/** Of these, the one for a hymn. Where an ἦχος has only the other size, that one. */
export function apichimaFor<T extends { apichima?: Apichima }>(hymn: { mode: number; style: Style }, size: Size, all: T[]): { chosen: T; asWritten: boolean } | undefined {
  const fits = (b: Before) => b.mode === hymn.mode && (!b.style || b.style === hymn.style);
  const found = all.flatMap((chosen) => {
    const place = chosen.apichima?.before.find(fits);
    return place ? [{ chosen, asWritten: !!place.asWritten }] : [];
  });
  return found.find(({ chosen }) => chosen.apichima!.size === size) ?? found[0];
}

/** Moves an ἀπήχημα so that its last note is the base of the hymn: the ἴσον it opens with. */
export function onBaseOf(hymn: Performance, apichima: Performance): Performance {
  const by = hymn.ison[0].moria - apichima.melody.at(-1)!.moria;
  const moved = <N extends { moria: number }>(notes: N[]) => notes.map((n) => ({ ...n, moria: n.moria + by }));
  return { ...apichima, melody: moved(apichima.melody), ison: moved(apichima.ison) };
}

/** The ἀπήχημα, a breath, and then the rest, in the beats of the rest. `lead` is where the rest starts. */
export function precede(apichima: Performance, rest: Arrangement): { arrangement: Arrangement; lead: number } {
  const pace = rest.tempo / apichima.tempo;
  const own = apichima.beats * pace, lead = own + Math.max(1, Math.round((BREATH_SECONDS * rest.tempo) / 60));
  const placed = <N extends { startBeat: number; beats: number }>(notes: N[]) =>
    notes.map((n) => ({ ...n, startBeat: n.startBeat * pace, beats: n.beats * pace }));
  const later = <N extends { startBeat: number }>(notes: N[]) => notes.map((n) => ({ ...n, startBeat: n.startBeat + lead }));
  const ison = placed(apichima.ison);
  ison.at(-1)!.beats += lead - own; // the ἴσον is held through the breath
  return {
    lead,
    arrangement: {
      ...rest, beats: rest.beats + lead, melody: [...placed(apichima.melody), ...later(rest.melody)],
      ison: [...ison, ...later(rest.ison)], taps: rest.taps.map((beat) => beat + lead),
    },
  };
}
