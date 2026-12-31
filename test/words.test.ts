import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { DRILLS } from '../src/exercises.ts';
import { GROUPS, parseScore } from '../src/neumes.ts';
import { INSTRUMENTS } from '../src/instruments.ts';
import { THEORIES } from '../src/theories/index.ts';
import { el } from '../web/words/el.ts';
import { en } from '../web/words/en.ts';

const GREEK = /[Ͱ-Ͽἀ-῿]/;
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

/** Every text and list, by its path; functions are left to the type checker. */
function texts(from: object, path = ''): [string, string][] {
  return Object.entries(from).flatMap(([key, value]): [string, string][] => (typeof value === 'string' ? [[`${path}${key}`, value]]
    : typeof value === 'object' ? texts(value, `${path}${key}.`) : []));
}

test('both languages say the same things, each in its own letters', () => {
  assert.deepEqual(texts(en).map(([path]) => path), texts(el).map(([path]) => path));
  for (const [path, text] of texts(en)) assert.doesNotMatch(text, GREEK, path);
  for (const [path, text] of texts(el)) assert.ok(GREEK.test(text) || path === 'explain.decimal', path);
});

test('the page holds no text of its own, and every text it asks for exists', () => {
  const html = read('../web/index.html');
  const asked = [...html.matchAll(/data-t(?:-label)?="([^"]*)"/g)].map(([, key]) => key);
  assert.ok(asked.length > 60);
  for (const key of asked) assert.ok(Object.hasOwn(el.page, key), key);
  assert.deepEqual(Object.keys(el.page).filter((key) => key !== 'app' && !asked.includes(key)), ['noApichima', 'smallApichima', 'largeApichima', 'themePhone', 'themeLight', 'themeDark']);
  assert.deepEqual(html.split('\n').filter((line) => GREEK.test(line)).map((line) => line.trim()), ['<legend>Γλώσσα / Language</legend>']);
});

test('what the engine and the scores tell the user is in both languages', () => {
  const labels = [...Object.values(DRILLS), ...Object.values(INSTRUMENTS).filter((i) => 'label' in i),
    ...Object.values(THEORIES).flatMap(({ scales, chroai }) => [...Object.values(scales), ...Object.values(chroai)])].map(({ label }) => label);
  for (const { label, about } of Object.values(THEORIES)) labels.push(label, about);
  for (const file of readdirSync(new URL('../scores/', import.meta.url))) {
    const { title, titleEn, genre, practice, apichima, doubts = [] } = parseScore(read(`../scores/${file}`));
    assert.equal(!genre, Boolean(practice || apichima), `${file}: the app lists the melodies of an ἦχος by genre`);
    if (practice || apichima) labels.push({ el: title, en: titleEn ?? title });
    for (const doubt of doubts) {
      assert.notEqual(doubt.en, doubt.el, file);
      assert.match(doubt.en, /[a-z]{3}/, file);
    }
  }
  for (const label of labels) {
    assert.match(label.el, GREEK);
    assert.doesNotMatch(label.en, GREEK, label.el);
  }
});

test('every neume has a name', () => {
  const { whole, parts } = el.neumes;
  for (const name of Object.keys(GROUPS)) assert.ok(whole[name] ?? name.split('-').every((part) => parts[part]), name);
});
