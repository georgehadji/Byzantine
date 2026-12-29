// A small additive synthesizer, good enough to judge the intervals by ear.
import { hertz } from './engine.ts';
import type { Performance } from './engine.ts';

export const SAMPLE_RATE = 44100;
const BLOCK = 128; // pitch and timbre are updated this often, about every 3 ms

interface Resonance { hz: number; width: number; gain: number }
interface Instrument {
  /** Constant detuning of each player, in cents. The first leads; the rest are softer, so they never cancel it. */
  players: number[];
  vibratoCents: number;
  /** Spectral slope of the source before the resonances. */
  tilt: number;
  floor: number;
  resonances: Resonance[];
  glide: number;
}

/** Vowel "αα" for low male voices; "ου" keeps the ίσον behind the melody. */
const AA: Resonance[] = [
  { hz: 700, width: 110, gain: 1 }, { hz: 1120, width: 120, gain: 0.6 },
  { hz: 2500, width: 200, gain: 0.35 }, { hz: 2900, width: 220, gain: 0.3 }, { hz: 3400, width: 300, gain: 0.12 },
];
const OU: Resonance[] = [
  { hz: 330, width: 90, gain: 1 }, { hz: 750, width: 110, gain: 0.35 }, { hz: 2400, width: 250, gain: 0.05 },
];
const STRING: Resonance[] = [
  { hz: 285, width: 60, gain: 0.7 }, { hz: 470, width: 90, gain: 1 }, { hz: 1000, width: 350, gain: 0.6 },
  { hz: 2600, width: 900, gain: 0.7 },
];

export const INSTRUMENTS = {
  choir: { players: [0, -5, 5, -2, 2], vibratoCents: 14, tilt: 0.9, floor: 0.04, resonances: AA, glide: 0.028 },
  violin: { players: [0], vibratoCents: 11, tilt: 0.8, floor: 0.12, resonances: STRING, glide: 0.018 },
  /** Steady and exact, for measuring. */
  tone: { players: [0], vibratoCents: 0, tilt: 2, floor: 1, resonances: [], glide: 0.004 },
} satisfies Record<string, Instrument>;
export type InstrumentName = keyof typeof INSTRUMENTS;
const ISON: Instrument = { players: [0, -5, 5], vibratoCents: 6, tilt: 0.9, floor: 0.03, resonances: OU, glide: 0.06 };

const TABLE_SIZE = 4096;
const SINE = Float32Array.from({ length: TABLE_SIZE }, (_, i) => Math.sin((2 * Math.PI * i) / TABLE_SIZE));

interface Segment { from: number; to: number; hz: number; repeated: boolean }

function play(out: Float32Array, segments: Segment[], instrument: Instrument, level: number) {
  instrument.players.forEach((cents, player) => {
    let phase = player * 0.37;
    let logHz = Math.log2(segments[0]?.hz ?? 1);
    let gain = 0;
    let index = 0;
    const rate = 5.1 + 0.35 * player;
    for (let start = 0; start < out.length; start += BLOCK) {
      const t = start / SAMPLE_RATE;
      while (index < segments.length - 1 && t >= segments[index].to) index++;
      const seg = segments[index];
      const sounding = seg !== undefined && t >= seg.from && t < seg.to;
      if (sounding) {
        const target = Math.log2(seg.hz);
        // After silence the note starts on pitch; otherwise the voice slides into it.
        logHz = gain < 0.02 ? target : target + (logHz - target) * Math.exp(-BLOCK / SAMPLE_RATE / instrument.glide);
      }
      const age = sounding ? t - seg.from : 0;
      const dip = sounding ? 1 - (seg.repeated ? 0.55 : 0.15) * Math.exp(-((age / 0.045) ** 2)) : 0;
      const nextGain = gain + (dip - gain) * (1 - Math.exp(-BLOCK / SAMPLE_RATE / (sounding ? 0.02 : 0.06)));
      if (!sounding && nextGain < 1e-4) { gain = 0; continue; }

      const swell = Math.min(1, Math.max(0, (age - 0.2) / 0.4));
      const vibrato = instrument.vibratoCents * swell * Math.sin(2 * Math.PI * rate * t + player);
      const hz = 2 ** (logHz + (cents + vibrato) / 1200);
      const amps: number[] = [];
      for (let h = 1; h * hz < 9000 && h <= 48; h++) {
        let shape = instrument.floor;
        for (const r of instrument.resonances) shape += r.gain / (1 + ((h * hz - r.hz) / r.width) ** 2);
        amps.push(shape * h ** -instrument.tilt);
      }
      const norm = (level * (player ? 0.4 : 1)) / Math.sqrt(amps.reduce((a, x) => a + x * x, 0));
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
  });
}

/** Schroeder reverb: four combs and two all-passes. */
function reverb(dry: Float32Array, mix: number): Float32Array {
  const wet = new Float32Array(dry.length);
  for (const delay of [1557, 1617, 1491, 1422]) {
    const line = new Float32Array(delay);
    for (let i = 0; i < dry.length; i++) {
      const y = line[i % delay];
      line[i % delay] = dry[i] + y * 0.86;
      wet[i] += y / 4;
    }
  }
  for (const delay of [225, 556]) {
    const line = new Float32Array(delay);
    for (let i = 0; i < wet.length; i++) {
      const y = line[i % delay];
      line[i % delay] = wet[i] + y * 0.5;
      wet[i] = y - wet[i] * 0.5;
    }
  }
  return dry.map((x, i) => x + wet[i] * mix);
}

export interface RenderOptions {
  instrument: InstrumentName;
  /** Pitch of the middle Νη. The default puts Δι at 196 Hz, for male voices. */
  niHz?: number;
  ison?: boolean;
}

export const DEFAULT_NI_HZ = 196 / 2 ** (42 / 72);

export function render(p: Performance, { instrument, niHz = DEFAULT_NI_HZ, ison = true }: RenderOptions): Float32Array {
  const seconds = (beats: number) => (beats * 60) / p.tempo;
  const out = new Float32Array(Math.ceil((seconds(p.beats) + (instrument === 'tone' ? 0.2 : 1.8)) * SAMPLE_RATE));
  play(out, p.melody.map((n, i) => ({
    from: seconds(n.startBeat),
    to: seconds(n.startBeat + n.beats),
    hz: hertz(n.moria, niHz) * (instrument === 'violin' ? 2 : 1), // the violin sounds an octave above the voices
    repeated: p.melody[i - 1]?.moria === n.moria,
  })), INSTRUMENTS[instrument], 0.3);
  if (ison) {
    play(out, p.ison.map((n) => ({
      from: seconds(n.startBeat), to: seconds(n.startBeat + n.beats), hz: hertz(n.moria, niHz), repeated: false,
    })), ISON, 0.12);
  }
  return instrument === 'tone' ? out : reverb(out, 0.35);
}

/** 16-bit mono WAV, normalised to leave a little headroom. */
export function toWav(samples: Float32Array): Buffer {
  let peak = 1e-9;
  for (const x of samples) peak = Math.max(peak, Math.abs(x));
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples.length * 2, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SAMPLE_RATE, 24); wav.writeUInt32LE(SAMPLE_RATE * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((x, i) => wav.writeInt16LE(Math.round((x / peak) * 29000), 44 + i * 2));
  return wav;
}
