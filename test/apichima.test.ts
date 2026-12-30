import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { apichimaFor, onBaseOf, precede } from '../src/apichima.ts';
import { perform } from '../src/engine.ts';
import { SIZES, parseScore } from '../src/neumes.ts';
import { STYLES } from '../src/notes.ts';
import { arrange, turns } from '../src/turns.ts';

const folder = new URL('../scores/', import.meta.url);
const files = readdirSync(folder).map((file) => ({ file, score: parseScore(readFileSync(new URL(file, folder), 'utf8')) }));
const all = files.map(({ score }) => score);
const read = (file: string) => files.find((f) => f.file === `${file}.txt`)!.score;

test('every ἦχος has a small and a large ἀπήχημα, and every kind of hymn has one', () => {
  for (let mode = 1; mode <= 8; mode++) {
    for (const size of SIZES) assert.ok(all.some((s) => s.mode === mode && s.apichima?.size === size), `${size} of ${mode}`);
    for (const style of STYLES) {
      for (const size of SIZES) {
        const fitting = all.filter(({ apichima }) => apichima?.size === size && apichima.before.some((b) => b.mode === mode && (b.style ?? style) === style));
        assert.ok(fitting.length <= 1, `${mode} ${style} ${size}`);
        const found = apichimaFor({ mode, style }, size, all);
        assert.ok(found, `${mode} ${style}`);
        if (`${mode} ${style}` !== '7 papadic') assert.equal(found.chosen.apichima!.size, size);
      }
    }
  }
});

test('each one leads to a note on which the hymn stands', () => {
  for (const { file, score } of files.filter(({ score: { practice, apichima } }) => !practice && !apichima)) {
    const hymn = perform(score), { chosen, asWritten } = apichimaFor(score, 'small', all)!;
    const first = asWritten ? perform(chosen) : onBaseOf(hymn, perform(chosen));
    assert.ok(hymn.melody.some((n) => n.moria === first.melody.at(-1)!.moria), file);
  }
});

test('the ἀπήχημα moves to the base of the hymn', () => {
  const names = (hymn: string, size: 'small' | 'large') => apichimaFor(read(hymn), size, all)!.chosen.title.split('απήχημα, ')[1];
  assert.deepEqual(['mode2-kekragarion', 'mode2-apolytikion', 'mode4-kekragarion', 'mode4-apolytikion', 'mode5-kekragarion', 'mode5-apolytikion', 'mode6-kekragarion', 'mode6-apolytikion']
    .map((hymn) => names(hymn, 'large')), ['νεανές', 'νεανές', 'άγια', 'λέγετος', 'ανέανες', 'ανανές', 'νεχεανές', 'νεανές']);
  assert.match(apichimaFor({ mode: 2, style: 'heirmologic' }, 'small', all)!.chosen.title, /νενανώ/);
  const last = (hymn: string) => onBaseOf(perform(read(hymn)), perform(apichimaFor(read(hymn), 'large', all)!.chosen)).melody.at(-1)!.moria;
  assert.deepEqual([last('mode1-apolytikion'), last('mode5-apolytikion')], [12, 54]); // printed from Κε, sung on Πα and on Κε
  const hymn = perform(read('mode8-apolytikion')), first = perform(read('mode8-apichima-small'));
  assert.equal(first.melody.at(-1)!.moria, 0);
  assert.equal(onBaseOf(hymn, first).melody.at(-1)!.moria, 30); // the hymn has its Νη on Γα
});

test('it sounds at its own speed, then a breath over the ἴσον, then the hymn', () => {
  const score = read('mode1-apolytikion'), hymn = perform(score), first = onBaseOf(hymn, perform(read('mode1-apichima-small')));
  const rest = arrange(hymn, turns(score, hymn, 0, { countIn: true }), true);
  const { arrangement, lead } = precede(first, rest);
  const seconds = (beats: number, tempo: number) => (beats * 60) / tempo;
  const count = first.melody.length;
  assert.ok(Math.abs(seconds(arrangement.melody[1].startBeat, hymn.tempo) - seconds(first.melody[1].startBeat, first.tempo)) < 1e-9);
  assert.ok(arrangement.melody.slice(count).every((n, i) => Math.abs(n.startBeat - lead - rest.melody[i].startBeat) < 1e-9));
  assert.equal(arrangement.taps[0], lead);
  assert.equal(arrangement.beats, lead + rest.beats);
  const held = arrangement.ison.reduce((sum, n) => sum + n.beats, 0);
  assert.ok(Math.abs(held + 4 - arrangement.beats) < 1e-9); // only the four taps have no ἴσον
});

test('a line that says wrongly where it belongs is refused', () => {
  const head = 'mode: 1\nstyle: papadic\ntempo: 60\n';
  for (const bad of ['apichima: small\n', 'apichima: small\nbefore: 9\n', 'apichima: small\nbefore: 1 slow\n', 'apichima: tiny\nbefore: 1\n']) {
    assert.throws(() => parseScore(`${head}${bad}---\nison`), Error, bad);
  }
});
