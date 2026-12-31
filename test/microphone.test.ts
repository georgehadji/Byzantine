import assert from 'node:assert/strict';
import { test } from 'node:test';

/** Every stream that was given, and what lets the next one come. */
const given: { open: boolean }[] = [];
let answer: (allowed: boolean) => void = () => undefined;
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
  mediaDevices: {
    getUserMedia: () => new Promise((resolve, reject) => {
      answer = (allowed) => {
        if (!allowed) { reject(new Error('NotAllowedError')); return; }
        const stream = { open: true };
        given.push(stream);
        resolve({ getTracks: () => [{ stop() { stream.open = false; } }] });
      };
    }),
  },
} });
const { closeMicrophone, openMicrophone } = await import('../web/microphone.ts');
const open = () => given.filter((stream) => stream.open).length;

test('a microphone that comes after the melody was stopped is closed at once', async () => {
  const asked = openMicrophone();
  closeMicrophone();
  answer(true);
  assert.equal(await asked, true);
  assert.equal(open(), 0);
});

test('to ask twice opens one microphone, which closes again', async () => {
  const before = given.length, first = openMicrophone();
  closeMicrophone();
  const second = openMicrophone();
  answer(true);
  assert.deepEqual(await Promise.all([first, second]), [true, true]);
  assert.deepEqual([given.length - before, open()], [1, 1]);
  closeMicrophone();
  assert.equal(open(), 0);
});

test('after a no the user can be asked again', async () => {
  const refused = openMicrophone();
  answer(false);
  assert.equal(await refused, false);
  const allowed = openMicrophone();
  answer(true);
  assert.equal(await allowed, true);
  closeMicrophone();
  assert.equal(open(), 0);
});
