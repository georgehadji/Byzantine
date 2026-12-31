import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { exercises } from '../src/exercises.ts';
import { GROUPS, parseNeumes, parseScore } from '../src/neumes.ts';
import { page, words } from '../src/page.ts';
import { canDraw, drawMartyria, drawNeume } from '../web/ez.ts';

const folder = new URL('../scores/', import.meta.url);
const files = readdirSync(folder);
const read = (file: string) => parseScore(readFileSync(new URL(file, folder), 'utf8'));
const hymns = files.filter((file) => file.includes('apolytikion'));

test('each syllable stands under its neume', () => {
  const { written } = parseNeumes('ison oligon+klasma [vou] rest1\n> Κύ- ρι-\nkentimata apostrophos\n> _ ε');
  assert.deepEqual(written.map((s) => (s.kind === 'neume' ? [s.name, s.first, s.syllable] : s.note)),
    [['ison', 0, 'Κύ-'], ['oligon', 1, 'ρι-'], 'vou', ['rest1', 2, undefined], ['kentimata', 2, ''], ['apostrophos', 3, 'ε']]);
});

test('words that do not fit the neumes are refused', () => {
  assert.throws(() => parseNeumes('ison oligon\n> Κύ-'), /1 syllables for 2 neumes/);
  assert.throws(() => parseNeumes('ison kentimata\n> Κύ- ρι-'), /κεντήματα/);
  assert.throws(() => parseNeumes('ison\n> Κύ-\noligon'), /no words/);
});

test('every hymn has words that begin with its title', () => {
  const bare = (text: string) => text.replace(/[,.·]/g, '').toLowerCase();
  assert.equal(hymns.length, 8);
  for (const file of hymns) {
    const score = read(file);
    assert.ok(bare(words(score)).startsWith(bare(score.title)), `${file}: ${words(score)}`);
    assert.doesNotMatch(words(score), /[-_]/, file);
  }
});

test('every hymn says where it comes from, and nothing else does', () => {
  for (const file of files) {
    const { source, practice, doubts = [] } = read(file);
    assert.equal(!!source, !practice, file);
    if (source) assert.match(source, /, σ\. \d+(-\d+)?$/, file);
    assert.ok(doubts.every((doubt) => doubt.el.length > 20), file);
  }
});

test('every neume, note and μαρτυρία of every score is on the page and can be drawn', () => {
  for (const score of [...files.map(read), ...exercises().map((e) => e.score)]) {
    const played = perform(score);
    const cells = page(score, played);
    const notes = cells.flatMap((cell) => (cell.kind === 'neume' ? Array.from({ length: cell.count }, (_, i) => cell.first + i) : []));
    assert.deepEqual(notes, played.melody.map((_, i) => i), score.title);
    assert.equal(cells.length, score.written.length + 1, score.title);
    for (const cell of cells) {
      const { pieces, width } = cell.kind === 'neume' ? drawNeume(cell) : drawMartyria(cell);
      assert.ok(pieces.length && width > 0);
      assert.ok(pieces.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)));
    }
  }
});

test('every έλξη has its sign in red beside the neume that carries it, and none is taken for a printed one', () => {
  const signs = new Set<string>();
  for (const score of files.map(read)) {
    const played = perform(score);
    for (const cell of page(score, played)) {
      if (cell.kind !== 'neume') continue;
      const drawn = played.melody.slice(cell.first, cell.first + cell.count).map(({ attraction }) => attraction);
      const shown = drawn.map((_, i) => cell.attractions?.find(({ of }) => of === i)?.sign ?? '');
      assert.deepEqual(shown, drawn.map((a) => (a ? `${a > 0 ? 'diesis' : 'yfesi'}${Math.abs(a)}` : '')), score.title);
      const { pieces } = drawNeume(cell), bare = drawNeume({ ...cell, attractions: undefined });
      assert.equal(pieces.filter(({ added }) => added).length, drawn.filter(Boolean).length, score.title);
      assert.ok(pieces.every(({ added, red }) => !added || red), score.title);
      assert.deepEqual(pieces.filter(({ added }) => !added), bare.pieces);
      for (const sign of shown) signs.add(sign);
    }
    assert.ok(page(score, perform(score, { attractions: false })).every((cell) => cell.kind === 'martyria' || !cell.attractions));
  }
  assert.deepEqual([...signs].filter(Boolean).sort(), ['diesis2', 'diesis4', 'diesis6', 'diesis8', 'yfesi2', 'yfesi4', 'yfesi6']);
});

// The reader never names it: in the books a πεταστή has its κέντημα over it, which is another step.
test('the EZ fonts lack only one of the neumes the engine knows', () => {
  const missing = Object.keys(GROUPS).filter((name) => {
    try { return !drawNeume({ name, signs: [] }).pieces.length; } catch { return true; }
  });
  assert.deepEqual(missing, ['petasti-kentima']);
  assert.deepEqual(Object.keys(GROUPS).filter((name) => !canDraw(name)), missing);
});

test('under a φθορά a μαρτυρία may give either name, and takes its sign from that scale', () => {
  const at = (note: string) => {
    const score = parseScore(`mode: 8\nstyle: papadic\ntempo: 60\n---\nison oligon oligon oligon+@soft:di [${note}]`);
    return page(score, perform(score)).at(-1);
  };
  assert.deepEqual(at('di'), { kind: 'martyria', note: 'di', family: 'soft' });
  assert.deepEqual(at('ga'), { kind: 'martyria', note: 'ga', called: 'di', family: 'soft' });
  assert.throws(() => at('ke'), /the neumes lead to/);
});
