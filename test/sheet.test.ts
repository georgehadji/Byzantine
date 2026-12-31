import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { SHEET_VERSION, SIGNS, cellOf, edit, keepable, nextSpot, restore, review, spotsOf, toCheck } from '../src/reader/sheet.ts';
import type { Desk, Edit, Sheet, SheetLine } from '../src/reader/sheet.ts';

const line = (text: string): SheetLine => ({
  print: '', left: 0, wide: 10,
  items: text.split(' ').map((word, i): ReadItem => {
    const station = /^\[(.*)\]$/.exec(word), [name, ...signs] = word.split('+');
    return { kind: station ? 'martyria' : 'neume', name: station?.[1] ?? name, signs: station ? [] : signs, from: i, to: i + 0.6, sure: 0.9 };
  }),
});
function frozen<T>(value: T): T {
  if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(frozen);
  return value;
}
const sheet: Sheet = frozen({ id: 'a', title: 'Α', mode: 1, style: 'sticheraric', lines: [line('ison oligon oligon [ga]'), line('oligon [di] apostrophos')] });
const go = (...edits: Edit[]) => edits.reduce<Desk>((desk, change) => frozen(edit(desk, change)), { sheet });
const itemAt = ({ sheet: { lines }, at }: Desk) => lines[at!.line].items[at!.index];

test('a correction is sure, and the sheet it came from stays as it was', () => {
  const desk = go({ do: 'look', at: { line: 0, index: 1 } }, { do: 'correct', as: { name: 'petasti' } });
  assert.equal(itemAt(desk).name, 'petasti');
  assert.equal(itemAt(desk).sure, 1);
  assert.equal(sheet.lines[0].items[1].name, 'oligon');
  assert.equal(desk.sheet.lines[1], sheet.lines[1]); // what did not change is shared
});

test('a neume has only one sign of each kind', () => {
  const desk = go({ do: 'look', at: { line: 0, index: 1 } }, { do: 'turn sign', sign: 'klasma' }, { do: 'turn sign', sign: 'psifiston' }, { do: 'turn sign', sign: 'dipli' });
  assert.deepEqual(itemAt(desk).signs, ['psifiston', 'dipli']);
  assert.deepEqual(itemAt(edit(desk, { do: 'turn sign', sign: 'dipli' })).signs, ['psifiston']);
  // The reader sees more kinds of γοργόν than the user is offered.
  const read = go({ do: 'look', at: { line: 0, index: 1 } }, { do: 'correct', as: { signs: ['digorgon-dot-left'] } }, { do: 'turn sign', sign: 'gorgon' });
  assert.deepEqual(itemAt(read).signs, ['gorgon']);
});

test('a neume is added after the one looked at and taken out again', () => {
  const added = go({ do: 'look', at: { line: 0, index: 1 } }, { do: 'insert' });
  assert.deepEqual(added.at, { line: 0, index: 2 });
  assert.equal(itemAt(added).name, 'ison');
  const gone = edit(added, { do: 'erase' });
  assert.deepEqual(gone.sheet, sheet);
  assert.deepEqual(go({ do: 'look', at: { line: 1, index: 2 } }, { do: 'erase' }).at, { line: 1, index: 1 });
  assert.equal(go({ do: 'insert' }).sheet, sheet); // nothing is looked at
});

test('what does not fit is shown, and a line left out is not sung', () => {
  const fine = review(sheet);
  assert.deepEqual(toCheck(sheet, fine), { doubts: [], misfits: [] });
  assert.equal(perform(fine.score).melody.length, 5);
  const wrong = go({ do: 'look', at: { line: 1, index: 0 } }, { do: 'correct', as: { name: 'apostrophos' } }).sheet;
  assert.equal(review(wrong).verdicts[1][0].fits, false);
  assert.deepEqual(toCheck(wrong, review(wrong)).misfits, [{ line: 1, index: 1 }]);
  const less = go({ do: 'turn line', line: 1 });
  assert.equal(perform(review(less.sheet).score).melody.length, 3);
  assert.deepEqual(review(less.sheet).verdicts[1][0], { cut: false, doubt: false });
  assert.equal(edit(less, { do: 'turn line', line: 1 }).sheet.lines[1].off, false);
});

test('the next spot is found from any place, and round again', () => {
  const all = spotsOf(sheet);
  assert.equal(all.length, 7);
  assert.deepEqual(nextSpot(all, undefined, 1), all[0]);
  assert.deepEqual(nextSpot(all, all[3], 1), all[4]);
  assert.deepEqual(nextSpot(all, all[6], 1), all[0]);
  assert.deepEqual(nextSpot(all, all[0], -1), all[6]);
  assert.deepEqual(nextSpot([all[5], all[2]], all[3], -1), all[2]);
});

test('every sign the reader knows can stand on a page', () => {
  for (const sign of SIGNS) {
    const cell = cellOf({ kind: 'neume', name: 'oligon', signs: [sign] }, sheet);
    assert.ok(cell.kind === 'neume' && (cell.phthora ? !cell.signs.length : cell.signs[0] === sign), sign);
  }
  assert.deepEqual(cellOf({ kind: 'martyria', name: 'di', signs: [] }, { mode: 6, style: 'sticheraric' }), { kind: 'martyria', note: 'di', family: 'hard' });
});

test('a kept sheet says its version; one without is from the first releases, and one from the future stays closed', () => {
  assert.equal(keepable(sheet).version, SHEET_VERSION);
  assert.deepEqual(restore(keepable(sheet)), sheet);
  assert.deepEqual(restore({ ...sheet } as object), sheet);
  assert.equal(restore({ ...sheet, version: SHEET_VERSION + 1 }), undefined);
});
