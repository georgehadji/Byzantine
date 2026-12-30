// The one sound system of the page. Whoever plays and whoever listens share its clock.
import { SAMPLE_RATE } from '../src/synth.ts';

let context: AudioContext | undefined;
/** The first call must come from a tap, or the phone keeps it silent. */
export const audio = () => context ??= new AudioContext({ sampleRate: SAMPLE_RATE }); // the rate of the sound, so stretches join without a click
