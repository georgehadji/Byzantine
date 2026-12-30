import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { parseFormulas } from '../src/formulas.ts';
import { page } from '../src/page.ts';
import { drawNeume } from '../web/ez.ts';

const folder = new URL('../formulas/', import.meta.url);
const tables = readdirSync(folder).map((file) => ({ file, formulas: parseFormulas(readFileSync(new URL(file, folder), 'utf8')) }));

test('every ἦχος has its formulas for both kinds of hymn', () => {
  assert.deepEqual(tables.map(({ file }) => file).sort(),
    [1, 2, 3, 4, 5, 6, 7, 8].flatMap((mode) => ['heirmologic', 'sticheraric'].map((style) => `mode${mode}-${style}.txt`)));
  for (const { file, formulas } of tables) {
    assert.equal(formulas.length, 8, file);
    for (const { score } of formulas) assert.equal(`mode${score.mode}-${score.style}.txt`, file);
    assert.deepEqual(formulas.map(({ times }) => times), formulas.map(({ times }) => times).sort((a, b) => b - a), file);
  }
});

test('every formula leads from its first note to its last, and can be drawn', () => {
  for (const { file, formulas } of tables) {
    formulas.forEach(({ from, to, score }, i) => {
      const played = perform(score); // throws if the neumes miss the μαρτυρία
      assert.deepEqual([played.stations[0].name, played.melody.at(-1)!.name], [from, to], `${file} ${i + 1}`);
      for (const cell of page(score, played)) if (cell.kind === 'neume') assert.ok(drawNeume(cell).pieces.length, `${file} ${i + 1}: ${cell.name}`);
    });
  }
});

test('a broken row is refused', () => {
  const table = (row: string) => `mode: 1\nstyle: heirmologic\ntempo: 168\n---\n${row}\n`;
  assert.equal(parseFormulas(table('3 2 | pa | oligon apostrophos [pa] | τά τα # a note'))[0].scores, 2);
  for (const row of ['2 3 | pa | ison [pa] | τα', '3 | pa | ison [pa] | τα', '3 2 | pa | ison | τα', '3 2 | pa | ison [pa]', '3 2 | pa | ison [pa] | τα | τα']) {
    assert.throws(() => parseFormulas(table(row)), /Bad formula/, row);
  }
});
