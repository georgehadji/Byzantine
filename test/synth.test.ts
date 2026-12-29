import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hertz, perform } from '../src/engine.ts';
import { parseScore } from '../src/neumes.ts';
import { DEFAULT_NI_HZ, SAMPLE_RATE, render } from '../src/synth.ts';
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
  for (const [instrument, octave, tolerance] of [['tone', 1, 1], ['violin', 2, 2], ['choir', 1, 4]] as const) {
    const sound = render(played, { instrument, ison: false });
    for (const n of played.melody) {
      const from = Math.round((n.startBeat + 0.3) * SAMPLE_RATE);
      const cents = measuredCents(sound.subarray(from, from + 1.6 * SAMPLE_RATE), hertz(n.moria, DEFAULT_NI_HZ) * octave);
      assert.ok(Math.abs(cents) <= tolerance, `${instrument} ${n.name} is ${cents} cents off`);
    }
  }
});

test('WAV output is well formed', () => {
  const wav = toWav(Float32Array.of(0, 0.5, -1));
  assert.equal(wav.length, 50);
  assert.equal(wav.readUInt32LE(40), 6);
  assert.equal(wav.readInt16LE(48), -29000);
});
