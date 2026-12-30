// Plucked strings over a skin, such as the κανονάκι: each string is a loop in which the pluck runs round and dies away.
// No recording is used. docs/voices.md says where the numbers come from.
import { BLOCK, SAMPLE_RATE, chance } from './sound.ts';
import type { Segment, Sounder } from './sound.ts';

export interface Plucked {
  /** The strings that are plucked as one, by how far each is from the note, in cents. */
  course: number[];
  /** Where the pick touches: a part of the string's length. */
  place: number;
  /** Seconds until a string that is left alone is silent (60 dB), and one whose note is over. */
  rings: number;
  damped: number;
  /** How quickly the high harmonics die: 0 never, towards 1 at once. */
  dullness: number;
  /** Strength of the lower octave, which the left hand adds to each new note. */
  octave: number;
  /** What the skin and the box under the bridge strengthen. */
  body: { hz: number; width: number; gain: number }[];
}

interface Pluck { start: number; shape: Float32Array }
interface Course { hz: number; plucks: Pluck[]; /** When the hand lets it die, and when it is plucked again. */ ends: [number, number][] }

/** One string. The loop is as long as one cycle, to a small part of a sample, so the pitch is exact. */
function string(hz: number, { rings, damped, dullness }: Plucked) {
  const w = (2 * Math.PI * hz) / SAMPLE_RATE;
  const lag = Math.atan2(dullness * Math.sin(w), 1 - dullness * Math.cos(w)) / w; // of the filter that dulls the sound
  const whole = SAMPLE_RATE / hz - lag;
  const line = new Float32Array(Math.floor(whole - 0.5));
  const rest = whole - line.length;
  const c = Math.sin(((1 - rest) * w) / 2) / Math.sin(((1 + rest) * w) / 2);
  const keep = (seconds: number) => 10 ** (-3 / (hz * seconds));
  const ringing = keep(rings), dying = keep(damped);
  const n = line.length;
  let at = 0, dull = 0, last = 0;
  return (pushed: Float32Array, out: Float32Array, from: number, to: number, free: boolean, level: number) => {
    const g = free ? ringing : dying;
    let k = at, d = dull, y = last; // kept close at hand: this is the innermost loop
    for (let i = from; i < to; i++) {
      const x = line[k], before = d;
      d = x + dullness * (d - x);
      y = c * (d - y) + before; // passes every pitch, and delays by a part of a sample
      line[k] = pushed[i] + g * y;
      if (++k === n) k = 0;
      out[i] += level * x;
    }
    at = k; dull = d; last = y;
  };
}

/** What the pick gives the string: a push, a little scrape, and both again when they return from the near end. */
function shape(hz: number, strength: number, place: number, random: () => number): Float32Array {
  const period = SAMPLE_RATE / hz, near = Math.round(place * period);
  const push = Math.round((0.00042 / Math.sqrt(strength)) * SAMPLE_RATE), scrape = Math.round(0.004 * SAMPLE_RATE);
  const size = strength * Math.sqrt(period / 100);
  const one = Float32Array.from({ length: Math.max(push, scrape) }, (_, i) =>
    size * ((i < push ? Math.sin((Math.PI * (i + 0.5)) / push) ** 2 : 0) + 0.05 * random() * (1 - i / scrape)));
  const both = new Float32Array(one.length + near);
  one.forEach((x, i) => { both[i] += x; both[i + near] -= x; });
  return both;
}

/** Plucks each note, and long notes again on every beat. A wave of the voice becomes quick plucks of the note above. */
export function pluck(segments: Segment[], strings: Plucked, level: number, beat: number): Sounder {
  const random = chance(77);
  const courses = new Map<number, Course>();
  const hit = (hz: number, seconds: number, strength: number, until: number) => {
    const key = Math.round(hz * 1000);
    let course = courses.get(key);
    if (!course) courses.set(key, course = { hz, plucks: [], ends: [] });
    const start = Math.max(0, Math.round((seconds + 0.003 * random()) * SAMPLE_RATE));
    course.plucks.push({ start, shape: shape(hz, strength * (1 + 0.08 * random()), strings.place, random) });
    course.ends.push([start / SAMPLE_RATE, until]);
  };
  for (const s of segments) {
    const strength = 10 ** ((s.force ?? 0) / 20) * (s.joined ? 0.75 : 1);
    const waves = s.wave ? s.to - s.wave.seconds : Infinity;
    hit(s.hz, s.from, strength, s.to);
    hit(s.hz / 2, s.from, strength * strings.octave, s.to);
    for (let k = 1; s.from + (k + 0.5) * beat < Math.min(s.to, waves + 0.5 * beat) + 1e-6; k++) hit(s.hz, s.from + k * beat, strength * (k % 2 ? 0.6 : 0.75), s.to);
    for (let k = 0; s.wave && k < s.wave.touches; k++) {
      const turn = s.wave.seconds / s.wave.touches;
      hit(s.hz * 2 ** (s.wave.cents / 1200), waves + (k + 0.3) * turn, strength * 0.7, waves + (k + 0.75) * turn);
      hit(s.hz, waves + (k + 0.75) * turn, strength * 0.7, s.to);
    }
  }

  const played = [...courses.values()].map((course) => ({
    ...course, next: 0, silentFrom: 0,
    strings: strings.course.map((cents) => string(course.hz * 2 ** (cents / 1200), strings)),
  }));
  const body = strings.body.map(({ hz, width, gain }) => {
    const r = Math.exp((-Math.PI * width) / SAMPLE_RATE);
    return { b: 2 * r * Math.cos((2 * Math.PI * hz) / SAMPLE_RATE), c: -r * r, gain: gain * (1 - r), y1: 0, y2: 0 };
  });
  let x1 = 0, x2 = 0;

  return (out, offset) => {
    const end = offset + out.length, sum = new Float32Array(out.length);
    for (const course of played) {
      const { plucks, ends } = course;
      // Skips strings that were not touched yet or have died away.
      const due = plucks.filter(({ start, shape }) => start < end && start + shape.length > offset);
      if (!due.length && offset >= course.silentFrom) continue;
      const pushed = new Float32Array(out.length);
      for (const { start, shape } of due) {
        for (let i = Math.max(0, start - offset); i < Math.min(out.length, start - offset + shape.length); i++) pushed[i] += shape[offset + i - start];
      }
      for (let i = 0; i < out.length; i += BLOCK) {
        const t = (offset + i) / SAMPLE_RATE;
        while (course.next < ends.length - 1 && ends[course.next + 1][0] <= t) course.next++;
        const free = t < ends[course.next][1];
        course.silentFrom = (Math.max(t, ends[course.next][1]) + 1.5 * strings.damped) * SAMPLE_RATE;
        for (const one of course.strings) one(pushed, sum, i, Math.min(out.length, i + BLOCK), free, level / course.strings.length);
      }
    }
    for (let i = 0; i < out.length; i++) {
      const x = sum[i], change = x - x2;
      x2 = x1; x1 = x;
      let y = 0.5 * x;
      for (const r of body) {
        const z = change + r.b * r.y1 + r.c * r.y2;
        r.y2 = r.y1; r.y1 = z;
        y += r.gain * z;
      }
      out[i] += y;
    }
  };
}
