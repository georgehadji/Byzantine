import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { KINDS, parseFormulas } from '../src/formulas.ts';
import { page } from '../src/page.ts';
import { DEFAULT_THEORY, THEORIES } from '../src/theories/index.ts';
import { drawNeume } from '../web/ez.ts';

const folder = new URL('../formulas/', import.meta.url);
const tables = readdirSync(folder).map((file) => ({ file, formulas: parseFormulas(readFileSync(new URL(file, folder), 'utf8')) }));

test('every ἦχος has its formulas for the kinds of melody', () => {
  for (const mode of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const kinds = tables.filter(({ formulas }) => formulas[0].score.mode === mode).map(({ formulas }) => formulas[0].kind);
    for (const kind of KINDS) assert.ok(kinds.includes(kind) || kind === 'slow-heirmologic', `mode ${mode}: ${kind}`);
  }
  for (const { file, formulas } of tables) {
    assert.ok(formulas.length >= 3 && formulas.filter(({ leads }) => !leads).length <= 40 && formulas.filter(({ leads }) => leads).length <= 20, file);
    for (const { table, times, score } of formulas) {
      assert.equal(`mode${score.mode}-${table}.txt`, file);
      assert.ok(times || score.branch, `${file}: only a branch takes what was not found`);
    }
    assert.equal(new Set(formulas.map(({ number }) => number)).size, formulas.length, file);
    assert.deepEqual(formulas.map(({ times }) => times), formulas.map(({ times }) => times).sort((a, b) => b - a), file);
    assert.equal(new Set(formulas.map(({ from, score }) => `${from} ${JSON.stringify(score.items)}`)).size, formulas.length, file);
  }
});

test('every formula leads from its first note to its last, and can be drawn', () => {
  for (const { file, formulas } of tables) {
    formulas.forEach(({ from, to, score }, i) => {
      const played = perform(score); // throws if the neumes miss the μαρτυρία
      assert.deepEqual([played.stations[0].name, played.stations.at(-1)!.name], [from, to], `${file} ${i + 1}`);
      for (const cell of page(score, played)) if (cell.kind === 'neume') assert.ok(drawNeume(cell).pieces.length, `${file} ${i + 1}: ${cell.name}`);
    });
  }
});

test('a formula that was in the app keeps its number, by which the user\'s favourites are known', () => {
  const numbered = (mode: number, kind: string, number: number) => tables.find(({ file }) => file === `mode${mode}-${kind}.txt`)!.formulas.find((one) => one.number === number)!;
  // The first and the last of two tables as they were in version 0.104.
  assert.deepEqual([1, 16].map((number) => numbered(1, 'heirmologic', number).score.written.length), [7, 7]);
  assert.deepEqual([1, 6].map((number) => numbered(7, 'papadic', number).score.written.length), [6, 9]);
});

test('the branches of an ἦχος have formulas in their own scale', () => {
  const { branches } = THEORIES[DEFAULT_THEORY];
  let led = 0;
  for (const [mode, named] of Object.entries(branches)) for (const [branch, { modes }] of Object.entries(named)) for (const [style, own] of Object.entries(modes)) {
    const found = tables.find(({ file }) => file === `mode${mode}-${style}-${branch}.txt`);
    if (!found) continue; // the hard chromatic εἱρμολογικόν of πλ. Β΄ has whole melodies only
    led++;
    assert.ok(found.formulas.every(({ score }) => perform(score).stations[0].scale === THEORIES[DEFAULT_THEORY].scales[own.scale]));
  }
  assert.equal(led, 9);
  // §111: the triphonic πλ. Δ΄ stands on Γα, which it calls Νη, so Κε has the place of a Βου.
  const table = tables.find(({ file }) => file === 'mode8-heirmologic-triphonic.txt')!.formulas;
  const pitch = (note: string) => table.flatMap(({ score }) => perform(score, { attractions: false }).melody).find(({ name }) => name === note)!.moria;
  assert.deepEqual([pitch('di') - pitch('ga'), pitch('ke') - pitch('di')], [12, 10]);
});

test('a formula with a φθορά leads to another scale', () => {
  const led = tables.flatMap(({ formulas }) => formulas.filter(({ leads }) => leads));
  assert.ok(led.length > 100);
  for (const { score } of led) assert.ok(score.written.some((sign) => sign.kind === 'neume' && sign.signs.some((name) => name.startsWith('@'))));
  assert.ok(tables.every(({ formulas }) => formulas.every(({ leads, score }) => leads === JSON.stringify(score.written).includes('"@'))));
});

test('a broken row is refused', () => {
  const table = (row: string) => `mode: 1\nkind: heirmologic\norigin: lists\nstyle: heirmologic\ntempo: 168\n---\n${row}\n`;
  assert.equal(parseFormulas(table('7 | 3 2 | pa | oligon apostrophos [pa] | τά τα # a note'))[0].number, 7);
  assert.throws(() => parseFormulas(table('').replace('kind: heirmologic', 'kind: fast')), /Unknown kind/);
  assert.throws(() => parseFormulas(table('').replace('origin: lists', 'origin: dreams')), /Unknown origin/);
  assert.equal(parseFormulas(table('1 | 0 0 | pa | ison [pa] | τα'))[0].times, 0);
  for (const row of ['1 | 2 3 | pa | ison [pa] | τα', '1 | 3 | pa | ison [pa] | τα', '1 | 3 0 | pa | ison [pa] | τα', '3 2 | pa | ison [pa] | τα', '1 | 3 2 | pa | ison | τα', '1 | 3 2 | pa | ison [pa]', '1 | 3 2 | pa | ison [pa] | τα | τα']) {
    assert.throws(() => parseFormulas(table(row)), /Bad formula/, row);
  }
});
