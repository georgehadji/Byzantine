// What the user has chosen. It outlives the page: Android may close or rebuild it at any time.
// Everyone may read `chosen`; only `choose` changes it, keeps it, and tells whoever follows that choice.
import { INSTRUMENTS } from '../src/instruments.ts';
import type { InstrumentName } from '../src/instruments.ts';
import { SIZES } from '../src/neumes.ts';
import type { Size } from '../src/neumes.ts';

const usual = {
  /** Empty as long as the phone decides. */
  language: '', theme: '' as '' | 'light' | 'dark',
  /** Look for a newer version of the app by itself. */
  autoUpdate: true,
  file: '', mode: 0,
  chart: false,
  instrument: 'choir' as InstrumentName, ison: true, attractions: true, attractionSigns: true, qualities: true,
  /** The ἀπήχημα before a hymn; empty for none. */
  apichima: '' as '' | Size,
  /** The pitch is in semitones from the usual one. */
  speed: 1, pitch: 0,
  repeat: false, answer: false, countIn: false, beat: false, ramp: false, listen: false,
  names: false, size: 1,
  /** Melodies by their file: those the user marked, and the last ones opened. */
  favourites: [] as string[], recent: [] as string[],
};
export type Choices = typeof usual;
/** From where to where a number goes, and in how many steps for each whole one. */
export const LIMITS = { speed: { from: 0.4, to: 1.6, steps: 10 }, pitch: { from: -7, to: 7, steps: 1 }, size: { from: 0.7, to: 2, steps: 10 } };
const within = ({ from, to, steps }: { from: number; to: number; steps: number }, value: number) =>
  Math.round(Math.min(to, Math.max(from, value)) * steps) / steps;

/** The choices after a change, with what follows from it. */
export function settled(before: Choices, change: Partial<Choices>): Choices {
  const now = { ...before, ...change };
  if (change.ramp) now.repeat = true; // it is a way to repeat
  if (change.listen) now.answer = true; // it listens where the singer answers
  if (!Object.hasOwn(INSTRUMENTS, now.instrument)) now.instrument = usual.instrument;
  if (!SIZES.includes(now.apichima as Size)) now.apichima = '';
  for (const name of ['favourites', 'recent'] as const) if (!Array.isArray(now[name])) now[name] = [];
  for (const name of ['speed', 'pitch', 'size'] as const) now[name] = within(LIMITS[name], now[name]);
  return now;
}

function kept(): Partial<Choices> {
  try {
    const all: Record<string, unknown> = JSON.parse(localStorage.getItem('chosen') ?? '{}');
    // `ramp` and `listen` bring their companions only when they are chosen, not when they are remembered.
    return Object.fromEntries(Object.entries(usual).map(([key, value]) => [key, typeof all[key] === typeof value ? all[key] : value]));
  } catch { return {}; } // damaged: the usual choices stand
}
const current: Choices = settled({ ...usual, ...kept() }, {});
export const chosen: Readonly<Choices> = current;

const followers: { keys: (keyof Choices)[]; act: () => void }[] = [];
/** Calls `act` once after each change of any of these. */
export const onChoice = (keys: (keyof Choices)[], act: () => void) => { followers.push({ keys, act }); };

export function choose(change: Partial<Choices>) {
  const now = settled(current, change);
  const changed = (Object.keys(now) as (keyof Choices)[]).filter((key) => now[key] !== current[key]);
  if (!changed.length) return;
  Object.assign(current, now);
  localStorage.setItem('chosen', JSON.stringify(current));
  for (const { keys, act } of followers) if (keys.some((key) => changed.includes(key))) act();
}
