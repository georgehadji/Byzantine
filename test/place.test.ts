import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { parseScore } from '../src/neumes.ts';
import { START, beatOf, courseOf, move, noteAt, repeated } from '../src/place.ts';
import type { Move, Place } from '../src/place.ts';

const score = parseScore(readFileSync(new URL('../scores/mode1-apolytikion.txt', import.meta.url), 'utf8'));
const course = courseOf(score, perform(score));
const go = (place: Place, ...moves: Move[]) => moves.reduce((at, to) => move(at, to, course), place);
/** The first note of a phrase. */
const first = (phrase: number) => noteAt(course, course.phrases[phrase][0]);
const on: Move = { to: 'phrase', way: 1, playing: false }, back: Move = { to: 'phrase', way: -1, playing: false };

test('a chosen note is lit and starts the next playing', () => {
  assert.deepEqual(go(START, { to: 'note', note: 7 }), { lit: 7, from: 7, stretch: undefined });
  assert.deepEqual(go(START, { to: 'note', note: 7 }, { to: 'heard', note: 12 }, { to: 'rest' }), { lit: 7, from: 7, stretch: undefined });
  assert.equal(go(START, { to: 'note', note: 7 }, { to: 'heard', note: 12 }, { to: 'rest here' }).from, 12);
  assert.deepEqual(go(START, { to: 'note', note: 7 }, { to: 'beginning' }), { ...START, stretch: undefined });
});

test('a step goes to the start of a phrase: first of this one, then of the one before', () => {
  assert.equal(go(START, on).lit, first(1));
  assert.equal(go(START, on, on, back).lit, first(1));
  const inside = { to: 'note', note: first(2) + 3 } as const;
  assert.equal(go(START, inside, back).lit, first(2));
  // While it plays, a tap just after the start of a phrase still means the one before.
  const justBegun = { to: 'heard', note: first(2) + 1 } as const;
  assert.equal(go(START, justBegun, { ...back, playing: true }).lit, first(1));
  assert.equal(go(START, back).lit, 0);
  const last: Place = { lit: first(course.phrases.length - 1), from: -1 };
  assert.equal(move(last, on, course), last);
});

test('a stretch is marked from either end, and given up by a note outside it', () => {
  const since = go(START, { to: 'repeat', since: 5 });
  assert.deepEqual(since, { lit: 5, from: 5, stretch: [5, first(1) - 1] });
  const both = go(since, { to: 'repeat', until: 9 });
  assert.deepEqual(both.stretch, [5, 9]);
  assert.deepEqual(repeated(course, both), [beatOf(course, 5), beatOf(course, 10)]);
  assert.deepEqual(go(both, { to: 'note', note: 8 }).stretch, [5, 9]);
  assert.equal(go(both, { to: 'note', note: 10 }).stretch, undefined);
  assert.equal(go(both, { to: 'whole' }).stretch, undefined);
  assert.deepEqual(go(START, { to: 'repeat', until: first(1) + 2 }).stretch, [first(1), first(1) + 2]);
  assert.deepEqual(go(both, { to: 'repeat', since: 20 }).stretch, [20, noteAt(course, course.phrases.findLast(([start]) => start <= beatOf(course, 20))![1] - 1e-6)]);
});

test('without a stretch the phrase is repeated, and no move changes the place it came from', () => {
  assert.deepEqual(repeated(course, START), course.phrases[0]);
  assert.deepEqual(repeated(course, go(START, on)), course.phrases[1]);
  const place = Object.freeze(go(START, { to: 'repeat', since: 5 }));
  for (const to of [on, back, { to: 'whole' }, { to: 'rest' }, { to: 'beginning' }] as Move[]) move(place, to, course);
});
