import assert from 'node:assert/strict';
import { test } from 'node:test';

const kept = new Map([['chosen', JSON.stringify({ speed: 7, pitch: 'x', ramp: true, instrument: 'lost', names: true, unknown: 1 })]]);
Object.assign(globalThis, { localStorage: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) } });
const { choose, chosen, onChoice, settled } = await import('../web/choices.ts');

test('what was kept comes back, except what this version cannot use', () => {
  assert.equal(chosen.names, true);
  assert.equal(chosen.speed, 1.6); // the nearest that can be chosen
  assert.equal(chosen.pitch, 0);
  assert.equal(chosen.instrument, 'choir');
  assert.equal(chosen.repeat, false); // it was turned off after the ramp was turned on
  assert.ok(!('unknown' in chosen));
});

test('a change is kept and told once to those who follow it', () => {
  const told: string[] = [];
  onChoice(['speed', 'pitch'], () => told.push('sound'));
  onChoice(['size'], () => told.push('size'));
  choose({ speed: 0.8, pitch: 3 });
  choose({ speed: 0.8 });
  assert.deepEqual(told, ['sound']);
  assert.equal(JSON.parse(kept.get('chosen')!).speed, 0.8);
  choose({ size: 1.234 });
  assert.equal(chosen.size, 1.2);
  assert.deepEqual(told, ['sound', 'size']);
});

test('a choice brings what it needs', () => {
  assert.equal(settled({ ...chosen, repeat: false }, { ramp: true }).repeat, true);
  assert.equal(settled({ ...chosen, answer: false }, { listen: true }).answer, true);
  assert.equal(settled({ ...chosen, ramp: true }, { repeat: false }).repeat, false);
});
