import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CALM, THROWN, isAtRest, speedOf, sprung, stretched, thrownTo } from '../src/motion.ts';
import type { Motion, Spring } from '../src/motion.ts';

const near = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
function run(start: Motion, target: number, spring: Spring, seconds: number, step = 1 / 60) {
  const path = [start];
  for (let t = 0; t < seconds; t += step) path.push(sprung(path.at(-1)!, target, spring, step));
  return path;
}

test('a spring goes on from the place and the speed it is given', () => {
  for (const spring of [CALM, THROWN]) {
    const start = { at: 300, speed: -900 };
    assert.deepEqual(sprung(start, 0, spring, 0), start);
    const soon = sprung(start, 0, spring, 1e-6);
    near((soon.at - start.at) / 1e-6, start.speed, 1);
  }
});

test('it does not matter how long the frames of the screen are', () => {
  for (const spring of [CALM, THROWN]) {
    const start = { at: 400, speed: 1200 }, whole = sprung(start, 50, spring, 0.2);
    const halves = sprung(sprung(start, 50, spring, 0.13), 50, spring, 0.07);
    near(whole.at, halves.at);
    near(whole.speed, halves.speed);
  }
});

test('a calm spring never swings past, a thrown one does so a little, and both come to rest', () => {
  assert.ok(run({ at: 500, speed: 0 }, 0, CALM, 1).every(({ at }) => at >= 0));
  const lowest = Math.min(...run({ at: 500, speed: 0 }, 0, THROWN, 1).map(({ at }) => at));
  assert.ok(lowest < 0 && lowest > -15, String(lowest));
  for (const spring of [CALM, THROWN]) assert.ok(isAtRest(run({ at: 500, speed: 0 }, 0, spring, 0.7).at(-1)!, 0));
});

test('a throw goes further than a finger, and a stop of the finger ends it', () => {
  near(thrownTo({ at: 100, speed: 0 }), 100);
  near(thrownTo({ at: 100, speed: 1000 }), 599, 1);
  const drag = [0, 10, 20, 30].map((ms) => ({ at: ms * 2, ms }));
  near(speedOf(drag, 32), 2000);
  assert.equal(speedOf(drag, 500), 0);
  assert.equal(speedOf([], 0), 0);
  assert.equal(speedOf(drag.slice(0, 1), 1), 0);
});

test('past an edge a thing follows less and less', () => {
  const steps = [0, 100, 200, 300, 1e6].map((past) => stretched(past, 600));
  assert.equal(steps[0], 0);
  assert.ok(steps[1] < 60 && steps[2] - steps[1] < steps[1] && steps[3] - steps[2] < steps[2] - steps[1]);
  assert.ok(steps[4] < 600);
});
