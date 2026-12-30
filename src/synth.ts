// Turns a performance into sound: the melody, the ίσον, the church and the beat, each added to the stretch before it goes out.
import { hertz } from './engine.ts';
import type { Performance } from './engine.ts';
import { INSTRUMENTS, holdIson } from './instruments.ts';
import type { Instrument, InstrumentName } from './instruments.ts';
import { knocks } from './knocks.ts';
import { church } from './room.ts';
import type { Church } from './room.ts';
import { BLOCK, SAMPLE_RATE } from './sound.ts';
import type { Segment, Sounder } from './sound.ts';

/** A performance, with the times at which the beat is tapped. */
export type Played = Performance & { taps?: number[] };

export interface RenderOptions {
  instrument: InstrumentName;
  /** Pitch of the middle Νη. The default puts Δι at 196 Hz, for male voices. */
  niHz?: number;
  ison?: boolean;
}

export const DEFAULT_NI_HZ = 196 / 2 ** (42 / 72);

/** Where an instrument is heard that names no other place. */
const CHURCH: Church = { mix: 0.17, seconds: 1.7, hardness: 0.62 };
/** Seconds that are kept for the sound to die away, after the echo of a church and without one. */
const AFTER_ECHO = 0.1, END = 0.2;
/** How long one stretch is, in samples: about two seconds. */
const STRETCH = BLOCK * Math.round((2 * SAMPLE_RATE) / BLOCK);

/** The notes as the makers of sound want them: in seconds and in Hz. */
function melodyOf(p: Played, niHz: number, seconds: (beats: number) => number): Segment[] {
  return p.melody.map((n, i) => ({
    from: seconds(n.startBeat),
    to: seconds(n.startBeat + n.beats),
    hz: hertz(n.moria, niHz),
    repeated: p.melody[i - 1]?.moria === n.moria,
    joined: n.joined,
    force: n.force,
    // The wave runs over the last beat of a long note.
    wave: n.wave && { touches: n.wave.touches, cents: 1200 * Math.log2(hertz(n.wave.moria, 1)), seconds: seconds(Math.min(1, n.beats)) },
  }));
}

/** The sound in stretches of about two seconds, so a long piece needs no more memory than a short one. */
export function* renderChunks(p: Played, { instrument, niHz = DEFAULT_NI_HZ, ison = true }: RenderOptions): Generator<Float32Array<ArrayBuffer>> {
  const seconds = (beats: number) => (beats * 60) / p.tempo;
  const { octave = 1, room = CHURCH, play }: Instrument = INSTRUMENTS[instrument];
  // The order matters: the church answers what stands before it, and the beat is tapped beside the singer.
  const sounders: Sounder[] = [
    play(melodyOf(p, niHz * octave, seconds), seconds(1)),
    ...ison ? holdIson(p.ison.map((n) => ({ from: seconds(n.startBeat), to: seconds(n.startBeat + n.beats), hz: hertz(n.moria, niHz) }))) : [],
    ...room ? [church(room)] : [],
    ...p.taps?.length ? [knocks(p.taps.map(seconds), 0.16)] : [],
  ];
  const length = Math.ceil((seconds(p.beats) + (room ? room.seconds + AFTER_ECHO : END)) * SAMPLE_RATE);
  for (let offset = 0; offset < length; offset += STRETCH) {
    const out = new Float32Array(Math.min(STRETCH, length - offset));
    for (const sound of sounders) sound(out, offset);
    yield out;
  }
}

export function render(p: Played, options: RenderOptions): Float32Array {
  return join([...renderChunks(p, options)]);
}

export function join(parts: Float32Array[]): Float32Array {
  const joined = new Float32Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) { joined.set(part, at); at += part.length; }
  return joined;
}
