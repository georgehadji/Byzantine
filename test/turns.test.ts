import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { exercises } from '../src/exercises.ts';
import { parseScore } from '../src/neumes.ts';
import { arrange, phrases, placeAt, turns } from '../src/turns.ts';

const score = parseScore(readFileSync(new URL('../scores/mode1-apolytikion.txt', import.meta.url), 'utf8'));
const played = perform(score);

test('phrases end where the words do, and cover the whole melody', () => {
  const found = phrases(score, played);
  assert.equal(found[0][0], 0);
  assert.equal(found.at(-1)![1], played.beats);
  found.slice(1).forEach(([from], i) => assert.equal(from, found[i][1]));
  const first = score.written.flatMap((s) => (s.kind === 'neume' ? [s] : []))
    .filter((s) => played.melody[s.first].startBeat < found[0][1]).map((s) => s.syllable).join(' ');
  assert.equal(first, 'Τοῦ λί- θου σφρα- γι- σθέν- τος ὑ- πὸ τῶν Ἰ- ου- δαί- ων,');
  assert.equal(found.length, 10);
});

test('a drill is practised one way at a time', () => {
  const thirds = exercises().find((e) => e.id === 'scale:diatonic:thirds')!.score;
  assert.equal(phrases(thirds, perform(thirds)).length, 2);
});

test('playing from a beat leaves out what comes before it', () => {
  const from = played.melody[20].startBeat;
  const list = turns(score, played, from, {});
  const { melody, beats } = arrange(played, list);
  assert.deepEqual(melody.map((n) => n.name), played.melody.slice(20).map((n) => n.name));
  assert.equal(melody[0].startBeat, 0);
  assert.equal(beats, played.beats - from);
  assert.deepEqual(placeAt(list, 1), { beat: from + 1, yours: false });
});

test('a repeated phrase is the one the beat stands in, over and over', () => {
  const [from, to] = phrases(score, played)[2];
  const list = turns(score, played, from + 1, { repeat: true });
  assert.ok(list.length > 20 && list.every((t) => t.from === from && t.to === to && !t.yours));
  const round = to - from + list[0].breath;
  assert.equal(placeAt(list, round * 3 + 0.5)!.beat, from + 0.5);
});

test('the singer answers each phrase over the ίσον alone', () => {
  const list = turns(score, played, 0, { answer: true });
  assert.deepEqual(list.slice(0, 2).map((t) => !!t.yours), [false, true]);
  assert.equal(list[0].to, list[1].to);
  const { melody, ison, beats } = arrange(played, list);
  assert.equal(melody.length, played.melody.length);
  const mine = list[0].to + list[0].breath;
  assert.ok(melody.every((n) => n.startBeat < list[0].to || n.startBeat >= 2 * mine));
  assert.equal(ison.reduce((sum, n) => sum + n.beats, 0), beats);
  assert.equal(placeAt(list, beats + 1), undefined);
});

test('any stretch can be repeated, slowly at first', () => {
  const stretch: [number, number] = [played.melody[5].startBeat, played.melody[9].startBeat];
  const list = turns(score, played, stretch[0], { repeat: true, stretch, ramp: true, answer: true });
  assert.ok(list.every((t) => t.from === stretch[0] && t.to === stretch[1]));
  assert.deepEqual(list.slice(0, 12).map((t) => Math.round(t.pace * 100)), [60, 60, 70, 70, 80, 80, 90, 90, 100, 100, 100, 100]);
  const { melody } = arrange(played, list);
  assert.ok(Math.abs(melody[1].startBeat - played.melody[5].beats / 0.6) < 1e-9);
  assert.equal(melody[4].startBeat, 2 * ((stretch[1] - stretch[0] + list[0].breath) / 0.6)); // after the answer
  // The written note is found at any pace.
  for (const [i, n] of melody.slice(0, 40).entries()) {
    assert.ok(Math.abs(placeAt(list, n.startBeat + 1e-9)!.beat - played.melody[5 + (i % 4)].startBeat) < 1e-6);
  }
});

test('the count gives one bar before the melody, and the beat is tapped only if wanted', () => {
  const from = played.melody[3].startBeat, list = turns(score, played, from, { countIn: true });
  const quiet = arrange(played, list), tapped = arrange(played, list, true);
  assert.deepEqual(quiet.taps, [0, 1, 2, 3]);
  assert.equal(quiet.melody[0].startBeat, 4);
  assert.deepEqual([0.5, 1, 3.9].map((b) => placeAt(list, b)!.count), [1, 2, 4]);
  assert.deepEqual(placeAt(list, 4), { beat: from, yours: false });
  assert.equal(tapped.taps.length, 4 + played.beats - Math.ceil(from));
});
