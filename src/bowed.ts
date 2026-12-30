// A small additive synthesizer for a bowed string, such as the violin: harmonics under the resonances of a body.
import { BLOCK, SAMPLE_RATE, waveCents } from './sound.ts';
import type { Segment, Sounder } from './sound.ts';

export interface Bowed {
  vibratoCents: number;
  /** Spectral slope of the source before the resonances. */
  tilt: number;
  floor: number;
  resonances: { hz: number; width: number; gain: number }[];
  /** Seconds in which the pitch slides into a new note. */
  glide: number;
}

const TABLE_SIZE = 4096;
const SINE = Float32Array.from({ length: TABLE_SIZE }, (_, i) => Math.sin((2 * Math.PI * i) / TABLE_SIZE));

export function bow(segments: Segment[], instrument: Bowed, level: number): Sounder {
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
