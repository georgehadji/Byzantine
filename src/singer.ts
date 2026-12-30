// One singer, made the way a voice is: pulses of the vocal folds and a little breath, shaped by the throat and mouth.
// No recording is used. docs/voices.md says where the numbers come from.
import { BLOCK, SAMPLE_RATE, chance, waveCents } from './sound.ts';
import type { Segment, Sounder } from './sound.ts';

interface Formant { hz: number; width: number }
export interface Singer {
  /** The resonances of the vowel for a note at `at` Hz, lowest first. */
  formants: Formant[];
  at: number;
  /** How far the two lowest resonances rise with the note: 0 stay, 1 follow it. */
  opening: number;
  /** From this note up, in Hz, the lowest resonance leans on the second harmonic. */
  leaning: number;
  /** The folds, as Fant's Rd: 0.7 is pressed and bright, 1 full, 2 soft and breathy. */
  softness: number;
  /** Strength of the breath in the voice. */
  breath: number;
  vibratoCents: number;
  vibratoHz: number;
  /** How unlike each other two cycles of the folds are: 1 for a voice in its prime, more for an old one. */
  roughness: number;
  /** How quickly the voice moves to the next note. It starts earlier the slower it is, and arrives on time. */
  agility: number;
}

const SILENT: Segment = { from: 0, to: 0, hz: 131 };

// ---- The folds: one cycle of the Liljencrants-Fant model for several degrees of softness.

const TABLE = 2048;
const HARMONICS = 96;
const SOFTNESS = [0.6, 0.8, 1.05, 1.35, 1.7, 2.1, 2.6];

interface Pulse { wave: Float32Array; /** Strength of each harmonic, from the first. */ harmonics: Float64Array }

/** Air flow of one cycle, differentiated, as the lips radiate it. The folds close at the start of the table. */
function pulse(rd: number): Pulse {
  const ra = (-1 + 4.8 * rd) / 100, rk = (22.4 + 11.8 * rd) / 100;
  const rg = rk / (4 * ((0.11 * rd) / (0.5 + 1.2 * rk) - ra));
  const peak = 1 / (2 * rg), close = peak * (1 + rk), w = Math.PI / peak;
  let e = 1 / ra; // solves e * ra = 1 - exp(-e * (1 - close))
  for (let i = 0; i < 60; i++) e = (1 - Math.exp(-e * (1 - close))) / ra;
  const open = (t: number, a: number) => -(Math.exp(a * (t - close)) * Math.sin(w * t)) / Math.sin(w * close);
  const rest = 1 - close, ending = Math.exp(-e * rest);
  const shut = (t: number) => -(Math.exp(-e * (t - close)) - ending) / (e * ra);
  // What flows out must stop again: the growth `a` makes the whole cycle sum to nothing.
  const sum = (a: number) =>
    -(a * Math.sin(w * close) - w * Math.cos(w * close) + w * Math.exp(-a * close)) / (a * a + w * w) / Math.sin(w * close)
    - ((1 - ending) / e - rest * ending) / (e * ra);
  let low = -40, high = 80;
  for (let i = 0; i < 40; i++) {
    const a = (low + high) / 2;
    if (sum(a) > 0) low = a; else high = a;
  }
  const steps = TABLE;
  const cycle = Float64Array.from({ length: steps }, (_, i) => (i / steps < close ? open(i / steps, low) : shut(i / steps)));
  // Only the harmonics below: a sharper edge would ring at wrong pitches.
  const wave = new Float32Array(TABLE + 1), harmonics = new Float64Array(HARMONICS);
  const turn = Float64Array.from({ length: steps }, (_, i) => Math.cos((2 * Math.PI * i) / steps));
  const cos = (i: number) => turn[i & (steps - 1)];
  const shift = Math.round(close * steps);
  for (let h = 1; h <= HARMONICS; h++) {
    let re = 0, im = 0;
    for (let i = 0; i < steps; i++) { re += cycle[i] * cos(h * (i - shift)); im += cycle[i] * cos(h * (i - shift) - steps / 4); }
    re *= 2 / steps; im *= 2 / steps;
    harmonics[h - 1] = Math.hypot(re, im);
    for (let i = 0; i <= TABLE; i++) wave[i] += re * cos(h * i) + im * cos(h * i - steps / 4);
  }
  return { wave, harmonics };
}
let made: Pulse[] | undefined;
const pulses = () => (made ??= SOFTNESS.map(pulse));

/** Between which two pulses a softness lies, and how far. */
function between(softness: number): [number, number] {
  const last = SOFTNESS.length - 1;
  if (softness <= SOFTNESS[0]) return [0, 0];
  if (softness >= SOFTNESS[last]) return [last - 1, 1];
  const i = SOFTNESS.findLastIndex((s) => s <= softness);
  return [i, (softness - SOFTNESS[i]) / (SOFTNESS[i + 1] - SOFTNESS[i])];
}

// ---- Throat and mouth: one resonator after another, so their balance is the one a real tube has.

interface Resonator { a: number; b: number; c: number }
function resonator({ hz, width }: Formant): Resonator {
  const r = Math.exp((-Math.PI * width) / SAMPLE_RATE);
  const b = 2 * r * Math.cos((2 * Math.PI * hz) / SAMPLE_RATE), c = -r * r;
  return { a: 1 - b - c, b, c };
}
function strengthAt({ a, b, c }: Resonator, hz: number): number {
  const w = (2 * Math.PI * hz) / SAMPLE_RATE;
  return a / Math.hypot(1 - b * Math.cos(w) - c * Math.cos(2 * w), b * Math.sin(w) + c * Math.sin(2 * w));
}

/** A real tube goes on resonating above the formants listed here, which lifts the high end. Applied `LIFTS` times. */
const LIFT = 2.6, LIFTS = 3;
const liftAt = (hz: number) => (1 + 2 * LIFT * (1 + LIFT) * (1 - Math.cos((2 * Math.PI * hz) / SAMPLE_RATE))) ** (LIFTS / 2);

/** The mouth for a note. High notes open it, and there its first resonance leans on a harmonic, as chanters do. */
function mouth(singer: Singer, hz: number, force: number): Formant[] {
  const rise = (hz / singer.at) ** singer.opening * (1 + 0.008 * force);
  return singer.formants.map((f, i) => {
    if (i > 1) return f;
    const at = f.hz * rise;
    if (i > 0) return { hz: at, width: f.width };
    const lean = 0.6 * Math.min(1, Math.max(0, (hz - singer.leaning) / 60));
    const second = 2 * hz;
    return { hz: at + lean * Math.max(-0.2 * at, Math.min(0.2 * at, second - at)), width: f.width };
  });
}

/** Loudness of the steady vowel, so that no note stands out only because a harmonic meets a resonance. */
function loudness(formants: Formant[], hz: number, softness: number): number {
  const tube = formants.map(resonator), [i, mix] = between(softness), table = pulses();
  let power = 0;
  for (let h = 1; h <= HARMONICS && h * hz < 8000; h++) {
    const source = table[i].harmonics[h - 1] * (1 - mix) + table[i + 1].harmonics[h - 1] * mix;
    power += (source * liftAt(h * hz) * tube.reduce((gain, r) => gain * strengthAt(r, h * hz), 1)) ** 2;
  }
  return Math.sqrt(power);
}

// ---- The singer.

/** A slow unrest between -1 and 1 that returns to 0 within a second or two, so the note keeps its pitch. */
function unrest(seed: number, slowest: number) {
  const next = chance(seed);
  const waves = [1, 1.83, 3.1, 4.7].map((k) => ({ w: 2 * Math.PI * slowest * k * (1 + 0.1 * next()), at: Math.PI * next(), size: 0.42 / k ** 0.5 }));
  return (t: number) => waves.reduce((sum, { w, at, size }) => sum + size * Math.sin(w * t + at), 0);
}

const STEP = BLOCK / SAMPLE_RATE;
const toward = (seconds: number) => 1 - Math.exp(-STEP / seconds);

/** Pitch is exactly the note's; vibrato and unrest move evenly around it. `seed` tells the singers of a group apart. */
export function sing(segments: Segment[], singer: Singer, level: number, { cents = 0, seed = 1, wander = 3.5 } = {}): Sounder {
  const table = pulses();
  const ahead = 1.44 / singer.agility;
  const random = chance(seed), hiss = chance(seed + 101);
  const drift = unrest(seed + 7, 1.1), swellUnrest = unrest(seed + 13, 0.7), mouthUnrest = unrest(seed + 29, 0.6), rateUnrest = unrest(seed + 31, 0.4);
  const steady = segments.map((s) => {
    const force = s.force ?? 0;
    const softness = singer.softness * 2 ** (-force / 14);
    const formants = mouth(singer, s.hz, force);
    return { softness, formants, gain: (level * 10 ** (force / 20) * (s.hz / singer.at) ** 0.1) / loudness(formants, s.hz, softness) };
  });
  const touches = (i: number) => i > 0 && segments[i].from - segments[i - 1].to < 1e-3;

  let index = 0, aim = 0;
  let pitch = Math.log2(segments[0]?.hz ?? SILENT.hz), speed = 0;
  let gain = 0, voiced = 0, softness = singer.softness + 0.8;
  let phase = 0, vibratoPhase = random(), jitter = 0, shimmer = 1, increment = 2 ** pitch / SAMPLE_RATE;
  let smooth = 0;
  const lifted = new Float64Array(LIFTS);
  const now = singer.formants.map((f) => ({ ...f }));
  const y1 = new Float64Array(now.length), y2 = new Float64Array(now.length);
  const a = new Float64Array(now.length), b = new Float64Array(now.length), c = new Float64Array(now.length);

  return (out, offset) => {
    for (let start = 0; start < out.length; start += BLOCK) {
      const t = (offset + start) / SAMPLE_RATE;
      while (index < segments.length - 1 && t >= segments[index].to) index++;
      while (aim < segments.length - 1 && t + ahead >= segments[aim].to) aim++;
      const seg = segments[index] ?? SILENT, held = steady[index];
      const sounding = t >= seg.from && t < seg.to;
      if (!sounding && gain < level * 1e-4) { gain = 0; voiced = 0; continue; }

      // Pitch: a quick, damped move from note to note. After silence it starts at once, from just below.
      if (sounding && voiced === 0) { pitch = Math.log2(seg.hz) - 20 / 1200; speed = 0; softness = singer.softness + 0.8; vibratoPhase = 0; now.forEach((f, i) => Object.assign(f, held.formants[i])); }
      const next = segments[aim] ?? SILENT;
      const target = Math.log2(sounding && (aim === index || touches(aim)) ? next.hz : seg.hz);
      const w = singer.agility;
      for (let k = 0; k < 4; k++) { speed += (STEP / 4) * (w * w * (target - pitch) - 2 * 0.8 * w * speed); pitch += (STEP / 4) * speed; }
      const age = sounding ? t - seg.from : 0, left = sounding ? seg.to - t : 0;

      // Strength: a new note is spoken again by a short softening around its start.
      const ease = (i: number, away: number) =>
        !touches(i) || segments[i].joined ? 0 : (segments[i].repeated ? 0.6 : 0.16) * Math.exp(-((away / 0.035) ** 2));
      const soft = sounding ? Math.max(ease(index, age), index + 1 < segments.length ? ease(index + 1, left) : 0) : 0;
      const bloom = 1 + 0.14 * Math.sin(Math.PI * Math.min(1, age / 1.4)) + 0.05 * swellUnrest(t);
      const wanted = sounding ? held.gain * (1 - soft) * bloom : 0;
      const before = gain;
      gain += (wanted - gain) * toward(sounding ? (voiced < 0.1 ? 0.03 : 0.014) : 0.055);
      voiced = sounding ? Math.min(1, voiced + STEP) : Math.max(0.05, voiced);
      softness += ((sounding ? held.softness + 0.9 * soft + 0.05 * swellUnrest(t + 5) : singer.softness + 1.2) - softness) * toward(0.03);

      // Vibrato comes on long notes only, and is never quite even.
      const grown = Math.min(1, Math.max(0, (age - 0.28) / 0.5)) * Math.min(1, left / 0.12);
      vibratoPhase += STEP * singer.vibratoHz * (1 + 0.06 * rateUnrest(t));
      const vibrato = singer.vibratoCents * grown * (1 + 0.25 * swellUnrest(t + 11)) * Math.sin(2 * Math.PI * vibratoPhase);
      const wave = sounding && seg.wave ? waveCents(seg.wave, left) : 0;
      const hz = 2 ** (pitch + (cents + vibrato + wander * drift(t) + wave) / 1200);
      const nextIncrement = hz / SAMPLE_RATE;

      const [low, mix] = between(softness);
      const one = table[low].wave, two = table[low + 1].wave;
      const loosening = 0.02 * mouthUnrest(t) - 0.07 * soft;
      for (let i = 0; i < now.length; i++) {
        const f = held?.formants[i] ?? singer.formants[i];
        now[i].hz += (f.hz - now[i].hz) * toward(0.04);
        now[i].width = f.width * (1 + 0.5 * soft);
        const r = resonator({ hz: now[i].hz * (1 + loosening * (i < 2 ? 1 : 0.3)), width: now[i].width });
        a[i] = r.a; b[i] = r.b; c[i] = r.c;
      }
      const airy = singer.breath * (1 + 1.5 * Math.max(0, softness - singer.softness));

      const end = Math.min(out.length, start + BLOCK);
      for (let i = start; i < end; i++) {
        const part = (i - start) / BLOCK;
        phase += (increment + (nextIncrement - increment) * part) * (1 + jitter);
        if (phase >= 1) { // no two cycles of the folds are alike
          phase -= 1;
          jitter = 0.0025 * singer.roughness * random();
          shimmer = 1 + 0.02 * singer.roughness * random();
        }
        const at = phase * TABLE, k = at | 0, f = at - k;
        const first = one[k] + (one[k + 1] - one[k]) * f, second = two[k] + (two[k + 1] - two[k]) * f;
        // Breath hisses mostly while the folds are open, which is the later part of the cycle.
        const noise = hiss();
        const rough = noise - smooth;
        smooth += 0.25 * rough;
        const open = phase > 0.35 ? Math.sin((Math.PI * (phase - 0.35)) / 0.65) : 0;
        let x = ((first + (second - first) * mix) * shimmer + airy * rough * (0.3 + open)) * (before + (gain - before) * part);
        for (let j = 0; j < LIFTS; j++) { const last = lifted[j]; lifted[j] = x; x += LIFT * (x - last); }
        for (let j = 0; j < a.length; j++) {
          const y = a[j] * x + b[j] * y1[j] + c[j] * y2[j];
          y2[j] = y1[j]; y1[j] = y; x = y;
        }
        out[i] += x;
      }
      increment = nextIncrement;
    }
  };
}

/** Several singers of one melody. They start each note up to `apart` seconds early or late, and wander more than one alone. */
export function singTogether(segments: Segment[], singers: { singer: Singer; cents: number }[], level: number, apart: number): Sounder {
  const all = singers.map(({ singer, cents }, i) => {
    const random = chance(300 + i);
    const shifts = segments.map(() => apart * random());
    const own = segments.map((s, k) => {
      const next = segments[k + 1];
      const end = next && next.from - s.to < 1e-3 ? shifts[k + 1] : shifts[k];
      return { ...s, from: s.from + shifts[k], to: s.to + end };
    });
    return sing(own, singer, level / Math.sqrt(singers.length), { cents, seed: 60 + i, wander: 6 });
  });
  return (out, offset) => { for (const one of all) one(out, offset); };
}
