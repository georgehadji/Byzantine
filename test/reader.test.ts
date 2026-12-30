import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { perform } from '../src/engine.ts';
import { GROUPS, parseNeumes, parseScore } from '../src/neumes.ts';
import { turnQuarters } from '../src/reader/image.ts';
import type { Gray } from '../src/reader/image.ts';
import { readPage } from '../src/reader/index.ts';
import type { ReadLine } from '../src/reader/index.ts';
import { layOut } from '../src/reader/layout.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { writeScore } from '../src/reader/score.ts';

/** Signs as "name x y", in widths of an ὀλίγον. */
const signs = (text: string) => text.split(', ').map((s) => {
  const [name, x, y] = s.split(' ');
  return { name, x: Number(x), y: Number(y), sure: 0.9 };
});
const names = (text: string) => layOut(signs(text)).map((item) => [item.name, ...item.signs].join('+'));

test('signs that stand together become one neume', () => {
  assert.deepEqual(names('oligon 1 0, kentima 1 -0.25, psifiston 1 0.2'), ['oligon-kentima-above+psifiston']);
  assert.deepEqual(names('oligon 1 0, kentimata 1 -0.25, gorgon 1 -0.45'), ['oligon-kentimata+gorgon']);
  assert.deepEqual(names('oligon 1 0, kentimata 1 0.2'), ['kentimata-oligon']);
  assert.deepEqual(names('petasti 1 0, ison 1 -0.3, klasma 1 0.3'), ['petasti-ison+klasma']);
  assert.deepEqual(names('elafron 1 0, apostrophos 1.05 0'), ['elafron-apostrophos']);
  assert.deepEqual(names('apostrophos 0.7 0, elafron 1.2 0'), ['synecheia-elafron']);
  assert.deepEqual(names('apostrophos 0.2 -0.24, oligon 1 0, elafron 0.8 -0.25, kentimata 1.35 -0.25'), ['synecheia-elafron-kentimata']);
});

test('signs that stand apart stay apart', () => {
  assert.deepEqual(names('ison 1 0, apostrophos 2 0, dot 2 0.3, m-di 2.8 0.2, dots 2.8 0.35, oligon 4 0'),
    ['ison', 'apostrophos+apli', 'di', 'oligon']);
  assert.deepEqual(names('vareia 0.5 0, ison 1.2 0'), ['ison+vareia']);
  assert.deepEqual(names('vareia 0.5 0, apostrophos 0.85 -0.1, dots 0.9 0.15'), ['apostrophos+vareia+dipli']);
  assert.deepEqual(names('oligon 1 0, kentimata 1 -0.25, apostrophos 1.45 -0.15'), ['oligon-kentimata', 'apostrophos']);
  assert.deepEqual(names('vareia 0.5 0, dot 0.7 0.05, ison 1.6 0'), ['rest1', 'ison']);
});

const neume = (text: string): ReadItem => {
  const [name, ...marks] = text.split('+');
  const station = /^\[(.+)\]$/.exec(name);
  return { kind: station ? 'martyria' : 'neume', name: station?.[1] ?? name, signs: marks, from: 0, to: 1, sure: 1 };
};
const lineOf = (text: string) => text.split(' ').map(neume);

test('a melody that misses the printed μαρτυρία is marked, and goes on from the printed note', () => {
  const read = writeScore([lineOf('ison oligon oligon [ga]'), lineOf('oligon oligon [di] apostrophos')], 'pa');
  assert.equal(read.body, 'ison oligon oligon [ga]\noligon oligon [=di] apostrophos');
  assert.deepEqual(read.fits, [[true, true, true, true], [false, false, false, undefined]]);
  assert.deepEqual(read.reached[1], ['di', 'ke', 'ke', 'ga']);
});

test('a second μαρτυρία with no neume before it begins a verse on its own note', () => {
  const read = writeScore([lineOf('ison oligon [vou]'), lineOf('[di] ison [di]')], 'pa');
  assert.equal(read.body, 'ison oligon [vou]\n[=di] ison [di]');
  assert.deepEqual(read.fits[1], [true, true, true]);
});

test('a hymn may start on another note than its base', () => {
  const read = writeScore([lineOf('ison oligon [ke]')], 'pa');
  assert.equal(read.start, 'di');
  assert.equal(read.body, 'ison oligon [ke]');
});

test('a φθορά takes the name of the note it stands on', () => {
  assert.equal(writeScore([lineOf('ison oligon oligon oligon+ph-soft-di [di]')], 'pa').body, 'ison oligon oligon oligon+@soft:di [di]');
});

test('the printed letter of the ἴσον is held from its neume on', () => {
  assert.deepEqual(names('ison 1 0, drone-pa 1 -0.6, gorgon 1 0.2'), ['ison+drone-pa+gorgon']);
  assert.equal(writeScore([lineOf('ison+drone-pa oligon ison+drone-melody')], 'pa').body, '[ison:pa] ison oligon [ison:melody] ison');
  // Over a melody near the lower Κε the letter means that one.
  assert.equal(writeScore([lineOf('ison+drone-ke ison')], 'pa').body, '[ison:ke,] ison ison');
  // On the neume that brings a φθορά the letter is written with the name from before it, as the score asks.
  assert.equal(writeScore([lineOf('ison+ph-hard-pa+drone-pa ison')], 'di').body, '[ison:di] ison+@hard:pa ison');
});

test('whatever was misread, the score can be played', () => {
  const marks = ['klasma', 'gorgon', 'digorgon', 'trigorgon', 'argon', 'dipli', 'diesis2', 'zygos', 'drone-ni', 'drone-melody', 'ph-hard-pa'];
  const bodies = [...Object.keys(GROUPS), 'rest1', 'stavros', 'petasti-yporroi', '[di]'];
  let seed = 7;
  const pick = <T>(list: T[]) => list[(seed = (seed * 48271) % 2147483647) % list.length];
  for (let round = 0; round < 60; round++) {
    const line = Array.from({ length: 12 }, () => {
      const body = pick(bodies);
      return neume(body === '[di]' ? body : [body, ...new Set([pick(marks), pick(marks)])].join('+'));
    });
    const { body, start } = writeScore([line], 'pa');
    const { items } = parseNeumes(body);
    perform({ title: '', mode: 1, style: 'sticheraric', tempo: 100, start, items, written: [] });
  }
});

/** Grey 8-bit PNG without interlace, which is what the test page is. */
function png(path: URL): Gray {
  const file = readFileSync(path), parts: Buffer[] = [];
  for (let at = 8; at < file.length;) {
    const size = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const width = file.readUInt32BE(16), height = file.readUInt32BE(20), raw = inflateSync(Buffer.concat(parts));
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const from = y * (width + 1), kind = raw[from];
    for (let x = 0; x < width; x++) {
      const left = x ? data[y * width + x - 1] : 0, up = y ? data[(y - 1) * width + x] : 0, corner = x && y ? data[(y - 1) * width + x - 1] : 0;
      const p = left + up - corner, [a, b, c] = [left, up, corner].map((v) => Math.abs(p - v));
      const guess = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][kind];
      data[y * width + x] = raw[from + 1 + x] + guess;
    }
  }
  return { width, height, data };
}

test('a printed page is read as the hymn that was transcribed from it by eye', () => {
  const lines = [...readPage(png(new URL('./pages/mode1-apolytikion.png', import.meta.url)))].map((s) => s.line).filter((l): l is ReadLine => !!l);
  const read = parseNeumes(writeScore(lines.map((line) => line.items), 'pa').body);
  const hymn = parseScore(readFileSync(new URL('../scores/mode1-apolytikion.txt', import.meta.url), 'utf8'));
  const list = (written: typeof hymn.written) => written.map((w) => (w.kind === 'neume' ? w.name : `[${w.note}]`));
  const want = list(hymn.written), got = list(read.written);
  // The hymn stands somewhere on the page, so what is before and after it costs nothing.
  let row = got.map(() => 0).concat(0);
  for (const [i, name] of want.entries()) {
    const next = [i + 1];
    for (let j = 1; j <= got.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(name !== got[j - 1]));
    row = next;
  }
  const wrong = Math.min(...row);
  assert.ok(wrong <= 0.04 * want.length, `${wrong} of ${want.length} neumes differ`);
});

test('a photo that lies on its side or upside down is read as well', () => {
  const page = png(new URL('./pages/mode1-apolytikion.png', import.meta.url));
  const start = (picture: Gray) => {
    for (const { line, all } of readPage(picture)) if (line) return [all, ...line.items.map(({ name }) => name)];
  };
  const upright = start(page), side = turnQuarters(page, 1);
  for (const turned of [side, turnQuarters(page, 2), turnQuarters(side, 2)]) assert.deepEqual(start(turned), upright);
});
