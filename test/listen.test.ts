import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hertz, perform } from '../src/engine.ts';
import { judge, listenTo, moriaOf, offBy } from '../src/listen.ts';
import type { Heard } from '../src/listen.ts';
import { parseScore } from '../src/neumes.ts';
import { pitchOf, windowFor } from '../src/pitch.ts';
import { SAMPLE_RATE } from '../src/sound.ts';
import { DEFAULT_NI_HZ, render } from '../src/synth.ts';

const cents = (a: number, b: number) => 1200 * Math.log2(a / b);

test('the pitch of a clear tone is found within three cents', () => {
  for (const rate of [44100, 48000]) {
    for (const hz of [82, 131, 196.4, 262, 440, 699, 880]) {
      const tone = Float32Array.from({ length: windowFor(rate) }, (_, i) =>
        [1, 0.6, 0.4, 0.3].reduce((sum, level, k) => sum + 0.1 * level * Math.sin((2 * Math.PI * hz * (k + 1) * i) / rate + k), 0));
      assert.ok(Math.abs(cents(pitchOf(tone, rate) ?? 1, hz)) < 3, `${hz} Hz at ${rate}: ${pitchOf(tone, rate)}`);
    }
  }
});

test('silence and noise have no pitch', () => {
  let seed = 1;
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  assert.equal(pitchOf(new Float32Array(2000), 44100), undefined);
  assert.equal(pitchOf(Float32Array.from({ length: windowFor(44100) }, () => 0.3 * noise()), 44100), undefined);
});

test('the voices of the app reach every note they sing, and a mistuned one is told by how much', () => {
  const played = perform(parseScore(
    'mode: 6\nstyle: sticheraric\ntempo: 80\n---\nison+klasma oligon+klasma oligon+klasma oligon+klasma apostrophos elafron+klasma'));
  const seconds = 60 / played.tempo, size = windowFor(SAMPLE_RATE);
  for (const instrument of ['man', 'athos', 'woman'] as const) {
    for (const wrong of [0, 3, -9]) {
      const sound = render(played, { instrument, ison: false, niHz: hertz(wrong, DEFAULT_NI_HZ) });
      const heard: Heard[] = [];
      for (let at = 0; at + size < sound.length; at += 1024) {
        const hz = pitchOf(sound.subarray(at, at + size), SAMPLE_RATE);
        if (hz) heard.push({ beat: (at + size / 2) / SAMPLE_RATE / seconds, moria: moriaOf(hz, DEFAULT_NI_HZ) });
      }
      for (const [i, note] of played.melody.entries()) {
        const { off, verdict } = judge(i, note, heard);
        assert.ok(Math.abs(off - wrong) <= 1, `${instrument} ${note.name}: ${off}, not ${wrong}`);
        if (wrong !== 3) assert.equal(verdict, wrong ? 'missed' : 'reached');
      }
    }
  }
});

test('any octave is right, and a note nobody sings is silent', () => {
  assert.equal(offBy(12 + 72, 12), 0);
  assert.equal(offBy(12 - 70, 12), 2);
  const { melody } = perform(parseScore('mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison oligon'));
  assert.equal(judge(1, melody[1], [{ beat: 0.5, moria: 12 }]).verdict, 'silent');
});

test('each turn of the singer is followed note by note and summed up once', () => {
  const played = perform(parseScore('mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison oligon oligon'));
  const singer = listenTo(played, DEFAULT_NI_HZ);
  assert.equal(singer.end(), undefined); // nobody has sung yet
  /** Sings the notes that far off; a gap is silence. */
  const sing = (off: (number | undefined)[]) => {
    const moments = [];
    for (let i = 0; i < 60; i++) {
      const beat = i / 20, note = Math.floor(beat), wrong = off[note];
      moments.push(singer.hear(note, beat, wrong === undefined ? undefined : hertz(played.melody[note].moria + wrong, DEFAULT_NI_HZ)));
    }
    return moments;
  };
  const moments = sing([0, 5, undefined]);
  assert.deepEqual(moments.map(({ begins }) => begins).indexOf(true), 0);
  assert.equal(moments.filter(({ begins }) => begins).length, 1);
  assert.equal(moments[2].off, undefined); // still on its way
  assert.equal(moments[10].off, 0);
  assert.equal(moments[30].off, 5);
  assert.deepEqual(moments.flatMap(({ judged }) => judged).map(({ verdict }) => verdict), ['reached', 'missed']);
  const result = singer.end()!;
  assert.deepEqual([result.judged[0].verdict, result.right, result.all], ['silent', 1, 3]);
  assert.equal(singer.end(), undefined);
  sing([0, 0, 0]);
  assert.equal(singer.end()!.right, 3);
});
