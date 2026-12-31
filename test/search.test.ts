import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { parseScore } from '../src/neumes.ts';
import { search, soundOf, withLatest } from '../src/search.ts';
import { el } from '../web/words/el.ts';
import { en } from '../web/words/en.ts';

const folder = new URL('../scores/', import.meta.url);
const melodies = readdirSync(folder).filter((file) => file.endsWith('.txt')).map((file) => {
  const { title, titleEn, mode } = parseScore(readFileSync(new URL(file, folder), 'utf8'));
  return { file, names: [title, titleEn ?? title], mode, more: [el.modeNames[mode - 1], el.modesInFull[mode - 1], en.modeNames[mode - 1]] };
});
const found = (query: string) => search(query, melodies).map(({ file }) => file);

test('a text is found however it is written', () => {
  for (const way of ['Κύριε, ἐκέκραξα', 'κυριε εκεκραξα', 'ΚΥΡΙΕ ΕΚΕΚΡΑΞΑ', 'κιριε εκεκραξα', 'kyrie ekekraxa', 'Kirie ekekraksa']) {
    assert.equal(soundOf(way), soundOf('Κύριε ἐκέκραξα'), way);
  }
  for (const way of ['χερουβικόν', 'χερουβικο', 'cherouvikon', 'cheroubikon', 'Cherubic']) {
    assert.equal(found(way).length, 16, way); // two in each ἦχος
  }
  assert.equal(found('Φωκαεως').length, 9); // the Ἀνοιξαντάρια too
  assert.deepEqual(found('phokaeus'), found('fokaeus'));
  assert.ok(found('makarios anir').length === 1 && found('μακάριος ἀνήρ').length === 1);
});

test('every word counts, and an ἦχος narrows the search', () => {
  assert.equal(found('χερουβικον βαρυς').length, 2);
  assert.equal(found('cherubic grave').length, 2);
  assert.equal(found('χερουβικον πλαγιος').length, 6);
  assert.deepEqual(search('χερουβικο δ', melodies).slice(0, 4).map(({ mode }) => mode), [4, 4, 8, 8], 'before the second, δεύτερος');
  assert.deepEqual(found('χερουβικον λιθου'), []);
  assert.deepEqual(found('  '), []);
  assert.deepEqual(found('ερουβικον'), [], 'words are matched from their beginning');
});

test('each ἦχος is found by its name in full', () => {
  for (const [i, name] of el.modesInFull.entries()) {
    const first = search(name, melodies)[0];
    assert.equal(first.mode, i + 1, name);
    assert.equal(soundOf(en.modesInFull[i]), soundOf(name), 'the same in Latin letters');
  }
});

test('what is named so comes before what only belongs there', () => {
  const list = [{ names: ['Τοῦ λίθου'], more: ['Βαρύς'] }, { names: ['Βαρύς'], more: [] }];
  assert.deepEqual(search('βαρυς', list), [list[1], list[0]]);
});

test('the latest stands first, once', () => {
  assert.deepEqual(withLatest(['a', 'b', 'c'], 'b', 3), ['b', 'a', 'c']);
  assert.deepEqual(withLatest(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
});
