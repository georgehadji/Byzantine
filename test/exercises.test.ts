import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { exercises } from '../src/exercises.ts';
import { THEORIES } from '../src/theories/index.ts';

const all = exercises();
const melodyOf = (id: string) => perform(all.find((e) => e.id === id)!.score).melody;
const steps = (moria: number[]) => moria.slice(1).map((m, i) => m - moria[i]);

test('there is one exercise for every scale and every χρόα', () => {
  const { scales, chroai } = THEORIES.committee;
  assert.deepEqual(all.map((e) => e.id),
    [...Object.keys(scales).map((s) => `scale:${s}`), ...Object.keys(chroai).map((c) => `chroa:${c}`)]);
});

test('a scale exercise climbs its own intervals and comes back down them, with no έλξη', () => {
  for (const [name, { steps: expected }] of Object.entries(THEORIES.committee.scales)) {
    const melody = melodyOf(`scale:${name}`);
    assert.deepEqual(steps(melody.map((n) => n.moria)), [...expected, ...expected.toReversed().map((s) => -s)], name);
    assert.ok(melody.every((n) => n.attraction === 0), name);
  }
});

test('the χρόες exercises follow the diagrams on p. 63', () => {
  const heard = (id: string) => melodyOf(id).map((n) => n.moria);
  assert.deepEqual(heard('chroa:zygos'), [42, 38, 22, 18, 0, 18, 22, 38, 42]);
  assert.deepEqual(heard('chroa:kliton'), [42, 38, 26, 12, 0, 12, 26, 38, 42]);
  assert.deepEqual(heard('chroa:spathi'), [54, 50, 54, 58, 54]);
});

test('the ίσον of an exercise holds the note it starts from', () => {
  for (const { id, score } of all) {
    const { melody, ison } = perform(score);
    assert.deepEqual(ison.map((n) => n.moria), [melody[0].moria], id);
  }
});
