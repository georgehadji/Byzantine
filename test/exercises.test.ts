import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { exercises, isokratima, isonNotes } from '../src/exercises.ts';
import { THEORIES } from '../src/theories/index.ts';

const all = exercises();
const melodyOf = (id: string) => perform(all.find((e) => e.id === id)!.score).melody;
const steps = (moria: number[]) => moria.slice(1).map((m, i) => m - moria[i]);

test('there is one plain exercise for every scale and every χρόα', () => {
  const { scales, chroai } = THEORIES.committee;
  assert.deepEqual(all.filter((e) => e.id === e.of).map((e) => e.id),
    [...Object.keys(scales).map((s) => `scale:${s}`), ...Object.keys(chroai).map((c) => `chroa:${c}`)]);
});

test('a scale exercise climbs its own intervals and comes back down them, with no έλξη', () => {
  for (const [name, { steps: expected }] of Object.entries(THEORIES.committee.scales)) {
    const melody = melodyOf(`scale:${name}`);
    assert.deepEqual(steps(melody.map((n) => n.moria)), [...expected, ...expected.toReversed().map((s) => -s)], name);
    assert.ok(melody.every((n) => n.attraction === 0), name);
  }
});

test('every leap is written and sung as its own two notes of the scale, up and down', () => {
  const walked = {
    thirds: [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 5, 6, 4, 5, 3, 4, 2, 3, 1, 2, 0],
    fourths: [0, 3, 1, 4, 2, 5, 3, 6, 4, 7, 4, 6, 3, 5, 2, 4, 1, 3, 0],
    fifths: [0, 4, 1, 5, 2, 6, 3, 7, 3, 6, 2, 5, 1, 4, 0],
    back: [0, 2, 1, 0, 3, 2, 1, 0, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 6, 7, 5, 6, 7, 4, 5, 6, 7, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0],
    sixths: [0, 5, 1, 6, 2, 7, 2, 6, 1, 5, 0],
    sevenths: [0, 6, 1, 7, 1, 6, 0],
    fan: [0, 1, 0, 2, 0, 3, 0, 4, 0, 5, 0, 6, 0, 7, 6, 7, 5, 7, 4, 7, 3, 7, 2, 7, 1, 7, 0],
  };
  for (const scale of Object.keys(THEORIES.committee.scales)) {
    const degrees = melodyOf(`scale:${scale}`).slice(0, 8);
    for (const [drill, path] of Object.entries(walked)) {
      const melody = melodyOf(`scale:${scale}:${drill}`);
      assert.deepEqual(melody.map((n) => [n.name, n.moria]), path.map((d) => [degrees[d].name, degrees[d].moria]), `${scale} ${drill}`);
      assert.ok(melody.every((n) => n.attraction === 0), `${scale} ${drill}`);
    }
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

test('an ἴσον alone holds one exact note', () => {
  const notes = isonNotes();
  assert.deepEqual([notes[0], notes.at(-1)], [{ name: 'di,', moria: -30 }, { name: "ni'", moria: 72 }]);
  const { melody, ison } = isokratima(notes[4]);
  assert.equal(melody.length, 0);
  assert.deepEqual(ison.map(({ name, moria }) => [name, moria]), [['pa', 12]]);
});
