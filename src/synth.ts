// Turns a performance into sound: modelled voices, plucked strings, and a small additive synthesizer for the violin.
import { hertz } from './engine.ts';
import type { Performance } from './engine.ts';
import type { Label } from './label.ts';
import { pluck } from './plucked.ts';
import type { Plucked } from './plucked.ts';
import { church } from './room.ts';
import { sing, singTogether } from './singer.ts';
import type { Singer } from './singer.ts';
import { BLOCK, SAMPLE_RATE, waveCents } from './sound.ts';
import type { Segment, Sounder } from './sound.ts';

export { SAMPLE_RATE };

interface Resonance { hz: number; width: number; gain: number }
interface Instrument {
  /** Shown to the user. An instrument without a label is for tests only. */
  label?: Label;
  /** Multiplies the written pitch. */
  octave?: number;
  vibratoCents: number;
  /** Spectral slope of the source before the resonances. */
  tilt: number;
  floor: number;
  resonances: Resonance[];
  glide: number;
}
/** One singer or several, each a little off the note by `cents`. */
interface Voices { label: Label; octave?: number; singers: { singer: Singer; cents: number }[] }
interface Strings { label: Label; octave?: number; strings: Plucked }

const STRING: Resonance[] = [
  { hz: 285, width: 60, gain: 0.7 }, { hz: 470, width: 90, gain: 1 }, { hz: 1000, width: 350, gain: 0.6 },
  { hz: 2600, width: 900, gain: 0.7 },
];

/** The resonances above the vowel: the third to fifth stand close together, which gives a trained voice its ring. */
const THROAT = [
  { hz: 2480, width: 130 }, { hz: 2820, width: 150 }, { hz: 3250, width: 200 }, { hz: 4300, width: 250 },
  { hz: 5400, width: 320 }, { hz: 6600, width: 450 }, { hz: 7900, width: 600 },
];
/** «α» of a man who chants, from averages over many chanters. */
const MAN: Singer = {
  formants: [{ hz: 560, width: 75 }, { hz: 1020, width: 90 }, ...THROAT],
  at: 131, opening: 0.25, leaning: 220, softness: 1.1, breath: 0.03, vibratoCents: 18, vibratoHz: 5.2,
};
/** «ου», softer, to stay behind the melody. */
const MAN_ISON: Singer = {
  formants: [{ hz: 340, width: 70 }, { hz: 760, width: 90 }, ...THROAT],
  at: 131, opening: 0.1, leaning: 220, softness: 1.5, breath: 0.03, vibratoCents: 5, vibratoHz: 4.9,
};
/** «α» of a woman, from averages over altos: a shorter throat, and above it a gentler ring than a man's. */
const WOMAN: Singer = {
  formants: [
    { hz: 800, width: 90 }, { hz: 1180, width: 110 }, { hz: 2850, width: 190 }, { hz: 3500, width: 220 }, { hz: 4100, width: 300 },
    { hz: 5200, width: 380 }, { hz: 6500, width: 500 }, { hz: 7900, width: 650 },
  ],
  at: 262, opening: 0.2, leaning: 340, softness: 1.35, breath: 0.035, vibratoCents: 17, vibratoHz: 5.5,
};
/** Another man: `size` is the length of the throat against the first. */
const manOf = (size: number, softness: number, vibratoHz: number): Singer => ({
  ...MAN, formants: MAN.formants.map(({ hz, width }) => ({ hz: hz / size, width })), softness, vibratoHz, vibratoCents: 13,
});

/** The κανονάκι has three strings for each note, in a box with windows of skin. */
const KANONAKI: Plucked = {
  course: [0, -0.8, 0.8], place: 0.13, rings: 3.2, damped: 0.8, dullness: 0.11, octave: 0.22,
  body: [{ hz: 290, width: 70, gain: 0.7 }, { hz: 520, width: 110, gain: 0.8 }, { hz: 1150, width: 260, gain: 0.5 }, { hz: 2600, width: 700, gain: 0.8 }],
};

export const INSTRUMENTS = {
  choir: { label: { el: 'Χορός', en: 'Choir' }, singers: [
    { singer: manOf(1, 1.15, 5.2), cents: 0 }, { singer: manOf(1.05, 1.3, 4.8), cents: -6 }, { singer: manOf(0.95, 1.05, 5.6), cents: 5 },
    { singer: manOf(1.02, 1.45, 5), cents: 3 }, { singer: manOf(0.98, 1.2, 5.4), cents: -4 }, { singer: manOf(1.08, 1.35, 4.7), cents: 2 },
  ] },
  man: { label: { el: 'Άνδρας', en: 'Man' }, singers: [{ singer: MAN, cents: 0 }] },
  /** Sounds an octave above the men, as when women sing the same melody. */
  woman: { label: { el: 'Γυναίκα', en: 'Woman' }, octave: 2, singers: [{ singer: WOMAN, cents: 0 }] },
  /** Sounds an octave above the men. */
  violin: { label: { el: 'Βιολί', en: 'Violin' }, octave: 2, vibratoCents: 11, tilt: 0.8, floor: 0.12, resonances: STRING, glide: 0.018 },
  /** Sounds an octave above the men, with the men's octave softly below it. */
  kanonaki: { label: { el: 'Κανονάκι', en: 'Kanonaki' }, octave: 2, strings: KANONAKI },
  /** Steady and exact, for measuring. */
  tone: { vibratoCents: 0, tilt: 2, floor: 1, resonances: [], glide: 0.004 },
} satisfies Record<string, Instrument | Voices | Strings>;
export type InstrumentName = keyof typeof INSTRUMENTS;
/** The men who hold the ίσον are never quite together. */
const ISON_CENTS = [0, -4, 4];
/** How early or late a singer of the choir may be, in seconds. */
const APART = 0.014;

const TABLE_SIZE = 4096;
const SINE = Float32Array.from({ length: TABLE_SIZE }, (_, i) => Math.sin((2 * Math.PI * i) / TABLE_SIZE));

function voice(segments: Segment[], instrument: Instrument, level: number): Sounder {
  let phase = 0;
  let logHz = Math.log2(segments[0]?.hz ?? 1);
  let gain = 0;
  let index = 0;
  return (out, offset) => {
    for (let start = 0; start < out.length; start += BLOCK) {
      const t = (offset + start) / SAMPLE_RATE;
      while (index < segments.length - 1 && t >= segments[index].to) index++;
      const seg = segments[index];
      const sounding = seg !== undefined && t >= seg.from && t < seg.to;
      if (sounding) {
        const target = Math.log2(seg.hz);
        // After silence the note starts on pitch; otherwise the voice slides into it.
        logHz = gain < 0.02 ? target : target + (logHz - target) * Math.exp(-BLOCK / SAMPLE_RATE / instrument.glide);
      }
      const age = sounding ? t - seg.from : 0;
      const force = sounding ? seg.force ?? 0 : 0;
      const dip = sounding ? 10 ** (force / 20) * (1 - (seg.joined ? 0 : seg.repeated ? 0.55 : 0.15) * Math.exp(-((age / 0.045) ** 2))) : 0;
      const nextGain = gain + (dip - gain) * (1 - Math.exp(-BLOCK / SAMPLE_RATE / (sounding ? 0.02 : 0.06)));
      if (!sounding && nextGain < 1e-4) { gain = 0; continue; }

      const swell = Math.min(1, Math.max(0, (age - 0.2) / 0.4));
      const vibrato = instrument.vibratoCents * swell * Math.sin(2 * Math.PI * 5.1 * t);
      const wave = sounding && seg.wave ? waveCents(seg.wave, seg.to - t) : 0;
      const hz = 2 ** (logHz + (vibrato + wave) / 1200);
      const amps: number[] = [];
      for (let h = 1; h * hz < 9000 && h <= 48; h++) {
        let shape = instrument.floor;
        for (const r of instrument.resonances) shape += r.gain / (1 + ((h * hz - r.hz) / r.width) ** 2);
        amps.push(shape * h ** (force * 0.03 - instrument.tilt)); // a stronger voice is also brighter
      }
      const norm = level / Math.sqrt(amps.reduce((a, x) => a + x * x, 0));
      const end = Math.min(out.length, start + BLOCK);
      for (let i = start; i < end; i++) {
        phase += hz / SAMPLE_RATE;
        if (phase >= 1) phase -= 1;
        let sum = 0;
        for (let h = 0; h < amps.length; h++) sum += amps[h] * SINE[(phase * (h + 1) * TABLE_SIZE) & (TABLE_SIZE - 1)];
        out[i] += sum * norm * (gain + ((nextGain - gain) * (i - start)) / BLOCK);
      }
      gain = nextGain;
    }
  };
}

/** Short knocks on wood, the same for every beat: the notation has no bars. */
function knocks(times: number[], level: number): Sounder {
  const length = Math.round(0.08 * SAMPLE_RATE);
  const starts = times.map((seconds) => Math.round(seconds * SAMPLE_RATE));
  return (out, offset) => {
    for (const start of starts) {
      for (let i = Math.max(0, start - offset); i < Math.min(out.length, start - offset + length); i++) {
        const t = (offset + i - start) / SAMPLE_RATE;
        const strike = Math.min(1, t / 0.001) * Math.exp(-t / 0.012);
        out[i] += level * strike * (Math.sin(2 * Math.PI * 1150 * t) + 0.5 * Math.sin(2 * Math.PI * 1890 * t));
      }
    }
  };
}

export interface RenderOptions {
  instrument: InstrumentName;
  /** Pitch of the middle Νη. The default puts Δι at 196 Hz, for male voices. */
  niHz?: number;
  ison?: boolean;
}

export const DEFAULT_NI_HZ = 196 / 2 ** (42 / 72);

/** The sound in stretches of about two seconds, so a long piece needs no more memory than a short one. */
export function* renderChunks(
  p: Performance & { taps?: number[] }, { instrument, niHz = DEFAULT_NI_HZ, ison = true }: RenderOptions,
): Generator<Float32Array<ArrayBuffer>> {
  const seconds = (beats: number) => (beats * 60) / p.tempo;
  const player: Instrument | Voices | Strings = INSTRUMENTS[instrument];
  const dry = 'resonances' in player && player.resonances.length === 0;
  const length = Math.ceil((seconds(p.beats) + (dry ? 0.2 : 1.8)) * SAMPLE_RATE);
  const melody = p.melody.map((n, i) => ({
    from: seconds(n.startBeat),
    to: seconds(n.startBeat + n.beats),
    hz: hertz(n.moria, niHz) * (player.octave ?? 1),
    repeated: p.melody[i - 1]?.moria === n.moria,
    joined: n.joined,
    force: n.force,
    // The wave runs over the last beat of a long note.
    wave: n.wave && { touches: n.wave.touches, cents: 1200 * Math.log2(hertz(n.wave.moria, 1)), seconds: seconds(Math.min(1, n.beats)) },
  }));
  const sounders = [
    'strings' in player ? pluck(melody, player.strings, 1.1, seconds(1))
    : 'resonances' in player ? voice(melody, player, 0.3)
    : player.singers.length > 1 ? singTogether(melody, player.singers, 0.3, APART)
    : sing(melody, player.singers[0].singer, 0.3),
  ];
  if (ison) {
    const held = p.ison.map((n) => ({
      from: seconds(n.startBeat), to: seconds(n.startBeat + n.beats), hz: hertz(n.moria, niHz),
    }));
    ISON_CENTS.forEach((cents, i) => sounders.push(sing(held, MAN_ISON, 0.07, { cents, seed: 40 + i })));
  }
  if (!dry) sounders.push(church(0.17, 1.7));
  if (p.taps?.length) sounders.push(knocks(p.taps.map(seconds), 0.16));
  const size = BLOCK * Math.round((2 * SAMPLE_RATE) / BLOCK);
  for (let offset = 0; offset < length; offset += size) {
    const out = new Float32Array(Math.min(size, length - offset));
    for (const sound of sounders) sound(out, offset);
    yield out;
  }
}

export function render(p: Performance & { taps?: number[] }, options: RenderOptions): Float32Array {
  return join([...renderChunks(p, options)]);
}

export function join(parts: Float32Array[]): Float32Array {
  const joined = new Float32Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) { joined.set(part, at); at += part.length; }
  return joined;
}
