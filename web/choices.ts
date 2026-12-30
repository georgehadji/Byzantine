// What the user has chosen. It outlives the page: Android may close or rebuild it at any time.
import { INSTRUMENTS } from '../src/synth.ts';
import type { InstrumentName } from '../src/synth.ts';
import { SIZES } from '../src/neumes.ts';
import type { Size } from '../src/neumes.ts';

export const chosen = {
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
};
try {
  const kept = JSON.parse(localStorage.getItem('chosen') ?? '{}');
  for (const key of Object.keys(chosen)) if (typeof kept[key] === typeof chosen[key as 'speed']) Object.assign(chosen, { [key]: kept[key] });
} catch { /* damaged: the usual choices stand */ }
if (!Object.hasOwn(INSTRUMENTS, chosen.instrument)) chosen.instrument = 'choir';
if (!SIZES.includes(chosen.apichima as Size)) chosen.apichima = '';

export const save = () => localStorage.setItem('chosen', JSON.stringify(chosen));
