import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hertz, perform } from '../src/engine.ts';
import { parseScore } from '../src/neumes.ts';
import { SAMPLE_RATE } from '../src/sound.ts';
import { DEFAULT_NI_HZ, render } from '../src/synth.ts';
import { toWav } from '../tools/wav.ts';

/** Strength of one frequency in a stretch of sound (Hann window). */
function strength(x: Float32Array, hz: number): number {
  let re = 0, im = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / x.length));
    const a = (2 * Math.PI * hz * i) / SAMPLE_RATE;
    re += v * Math.cos(a); im += v * Math.sin(a);
  }
  return Math.hypot(re, im);
}
/** Centre of the energy around a pitch: several slightly detuned voices have no single peak. */
function measuredCents(x: Float32Array, expected: number): number {
  let sum = 0, weight = 0;
  for (let c = -40; c <= 40; c += 1) {
    const energy = strength(x, expected * 2 ** (c / 1200)) ** 2;
    sum += c * energy; weight += energy;
  }
  return sum / weight;
}

test('Δι is 196 Hz by default', () => assert.ok(Math.abs(hertz(42, DEFAULT_NI_HZ) - 196) < 1e-9));

test('the sound has the pitches the engine computed', () => {
  // Hard chromatic Πα Βου Γα Δι, two beats each at 60: intervals a piano cannot play.
  const played = perform(parseScore(
    'mode: 6\nstyle: sticheraric\ntempo: 60\n---\nison+klasma oligon+klasma oligon+klasma oligon+klasma'));
  for (const [instrument, octave, tolerance] of [['tone', 1, 1], ['violin', 2, 2], ['choir', 1, 4], ['man', 1, 3], ['athos', 1, 4], ['woman', 2, 4], ['kanonaki', 2, 2]] as const) {
    const sound = render(played, { instrument, ison: false });
    for (const n of played.melody) {
      const from = Math.round((n.startBeat + 0.3) * SAMPLE_RATE);
      const cents = measuredCents(sound.subarray(from, from + 1.6 * SAMPLE_RATE), hertz(n.moria, DEFAULT_NI_HZ) * octave);
      assert.ok(Math.abs(cents) <= tolerance, `${instrument} ${n.name} is ${cents} cents off`);
    }
  }
});

test('the ἴσον behind the man has the pitch the engine computed', () => {
  const played = perform(parseScore('mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison+dipli'));
  const sound = render(played, { instrument: 'man' }), alone = render(played, { instrument: 'man', ison: false });
  const held = sound.map((x, i) => x - alone[i]).subarray(SAMPLE_RATE, 2.6 * SAMPLE_RATE);
  const cents = measuredCents(held, hertz(played.ison[0].moria, DEFAULT_NI_HZ));
  assert.ok(Math.abs(cents) <= 4, `${cents} cents off`);
});

test('every voice sings high and low notes about equally strongly, and nothing is too loud', () => {
  const played = perform(parseScore(
    'mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison+klasma oligon+klasma oligon+klasma oligon+klasma oligon+klasma oligon+klasma oligon+klasma oligon+klasma'));
  for (const [instrument, spread] of [['man', 3], ['athos', 3], ['woman', 3], ['choir', 4], ['kanonaki', 6]] as const) {
    const sound = render(played, { instrument });
    const levels = played.melody.map(({ startBeat }) => {
      const x = sound.subarray((startBeat + 0.5) * SAMPLE_RATE, (startBeat + 1.5) * SAMPLE_RATE);
      return 10 * Math.log10(x.reduce((sum, v) => sum + v * v, 0) / x.length);
    });
    assert.ok(Math.max(...levels) - Math.min(...levels) < spread, `${instrument}: ${levels.join(' ')}`);
    assert.ok(sound.every((x) => Math.abs(x) < 2.4), `${instrument}: the player leaves room for 2.4`);
  }
});

test('the church of the monk answers longer than the usual one, and dies away before the end', () => {
  const played = perform(parseScore('mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison+dipli'));
  const loudness = (x: Float32Array) => x.reduce((sum, v) => sum + v * v, 0);
  const tail = (instrument: 'man' | 'athos') => {
    const sound = render(played, { instrument, ison: false });
    const at = (seconds: number) => loudness(sound.subarray(seconds * SAMPLE_RATE, (seconds + 0.2) * SAMPLE_RATE));
    assert.ok(loudness(sound.subarray(-0.1 * SAMPLE_RATE)) < 1e-4 * at(1), instrument);
    return at(4) / at(1);
  };
  assert.ok(tail('athos') > 5 * tail('man'));
});

test('the κανονάκι plucks a long note again on every beat, and then falls silent', () => {
  const played = perform(parseScore('mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison+dipli'));
  const sound = render(played, { instrument: 'kanonaki', ison: false });
  const loudness = (from: number) => sound.subarray(from * SAMPLE_RATE, (from + 0.08) * SAMPLE_RATE).reduce((sum, x) => sum + x * x, 0);
  for (const beat of [1, 2]) assert.ok(loudness(beat + 0.01) > 2 * loudness(beat - 0.1), `beat ${beat}`);
  assert.ok(loudness(4.6) < 1e-3 * loudness(0.01));
});

test('speed changes the time, not the pitch', () => {
  const score = parseScore('mode: 1\nstyle: sticheraric\ntempo: 120\n---\nison oligon oligon');
  const normal = perform(score), slow = perform(score, { speed: 0.5 });
  assert.deepEqual(slow.melody, normal.melody);
  const seconds = (p: typeof normal) => render(p, { instrument: 'tone' }).length / SAMPLE_RATE - 0.2;
  assert.ok(Math.abs(seconds(normal) - 1.5) < 0.01);
  assert.ok(Math.abs(seconds(slow) - 3) < 0.01);
});

test('a sign of quality changes the strength or waves the voice, and the note keeps its pitch', () => {
  const played = perform(parseScore(
    'mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison+klasma ison+vareia+klasma apostrophos+klasma+omalon oligon+klasma'));
  const sound = render(played, { instrument: 'man', ison: false });
  const middle = (i: number) => sound.subarray((2 * i + 0.2) * SAMPLE_RATE, (2 * i + 0.95) * SAMPLE_RATE);
  const loudness = (x: Float32Array) => 10 * Math.log10(x.reduce((sum, v) => sum + v * v, 0) / x.length);
  assert.ok(Math.abs(loudness(middle(1)) - loudness(middle(0)) - 4) < 1);
  const [, , waved] = played.melody;
  const hz = hertz(waved.moria, DEFAULT_NI_HZ);
  assert.ok(Math.abs(measuredCents(middle(2), hz)) < 5);
  const upper = hertz(waved.moria + waved.wave!.moria, DEFAULT_NI_HZ);
  const last = sound.subarray(5 * SAMPLE_RATE, 6 * SAMPLE_RATE);
  assert.ok(strength(last, upper) > 3 * strength(middle(2), upper), 'the wave reaches the note above');
});

test('a tapped beat is heard at its time and nowhere else', () => {
  const played = perform(parseScore('mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison+dipli'));
  const plain = render(played, { instrument: 'violin' }), tapped = render({ ...played, taps: [0, 2] }, { instrument: 'violin' });
  const loudest = (seconds: number) => {
    let most = 0;
    for (let i = seconds * SAMPLE_RATE; i < (seconds + 0.1) * SAMPLE_RATE; i++) most = Math.max(most, Math.abs(tapped[i] - plain[i]));
    return most;
  };
  assert.ok(loudest(0) > 0.05 && loudest(2) > 0.05);
  assert.equal(loudest(1), 0);
});

test('WAV output is well formed', () => {
  const wav = toWav(Float32Array.of(0, 0.5, -1));
  assert.equal(wav.length, 50);
  assert.equal(wav.readUInt32LE(40), 6);
  assert.equal(wav.readInt16LE(48), -29000);
});
