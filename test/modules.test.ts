import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { perform } from '../src/engine.ts';
import { parseScore } from '../src/neumes.ts';
import { join as joinSound, render, renderChunks } from '../src/synth.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const filesIn = (dir: string) =>
  readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' }).map((f) => posix.join(dir, f.replaceAll('\\', '/')));

/** What each part of the engine may import. A new school may import only the theory it fills in. */
const ALLOWED: Record<string, string[]> = {
  'src/label.ts': [],
  'src/notes.ts': [],
  'src/neumes.ts': ['src/label.ts', 'src/notes.ts'],
  'src/formulas.ts': ['src/neumes.ts'],
  'src/theory.ts': ['src/label.ts', 'src/notes.ts'],
  'src/theories/index.ts': ['src/theory.ts', 'src/theories/'],
  'src/theories/': ['src/theory.ts', 'src/notes.ts'],
  'src/engine.ts': ['src/notes.ts', 'src/neumes.ts', 'src/theory.ts', 'src/theories/index.ts'],
  'src/exercises.ts': ['src/label.ts', 'src/engine.ts', 'src/neumes.ts', 'src/notes.ts', 'src/theory.ts', 'src/theories/index.ts'],
  'src/page.ts': ['src/engine.ts', 'src/neumes.ts', 'src/theory.ts', 'src/theories/index.ts'],
  'src/turns.ts': ['src/engine.ts', 'src/neumes.ts'],
  'src/place.ts': ['src/engine.ts', 'src/neumes.ts', 'src/turns.ts'],
  'src/apichima.ts': ['src/engine.ts', 'src/neumes.ts', 'src/notes.ts', 'src/turns.ts'],
  'src/pitch.ts': [],
  'src/search.ts': [],
  'src/motion.ts': [],
  'src/listen.ts': ['src/engine.ts', 'src/notes.ts'],
  // The reader: a picture goes in, neumes come out. Only its last step knows music.
  'src/reader/image.ts': [],
  'src/reader/lines.ts': ['src/reader/image.ts'],
  'src/reader/network.ts': ['src/reader/image.ts'],
  'src/reader/weights.ts': ['src/reader/network.ts'],
  'src/reader/signs.ts': ['src/reader/image.ts', 'src/reader/lines.ts', 'src/reader/network.ts', 'src/reader/weights.ts'],
  'src/reader/layout.ts': ['src/reader/signs.ts'],
  'src/reader/score.ts': ['src/reader/layout.ts', 'src/neumes.ts', 'src/notes.ts'],
  'src/reader/sheet.ts': ['src/reader/layout.ts', 'src/reader/score.ts', 'src/neumes.ts', 'src/notes.ts', 'src/page.ts', 'src/theory.ts', 'src/theories/index.ts'],
  'src/reader/index.ts': ['src/reader/image.ts', 'src/reader/layout.ts', 'src/reader/lines.ts', 'src/reader/signs.ts'],
  'src/synth.ts': ['src/engine.ts', 'src/instruments.ts', 'src/knocks.ts', 'src/notes.ts', 'src/room.ts', 'src/sound.ts', 'src/theory.ts', 'src/theories/index.ts'],
  'src/instruments.ts': ['src/label.ts', 'src/bowed.ts', 'src/plucked.ts', 'src/singer.ts', 'src/sound.ts'],
  'src/bowed.ts': ['src/sound.ts'],
  'src/knocks.ts': ['src/sound.ts'],
  'src/sound.ts': [],
  'src/singer.ts': ['src/sound.ts'],
  'src/plucked.ts': ['src/sound.ts'],
  'src/room.ts': ['src/sound.ts'],
};

/** The screens, from the bottom up. A file may import what stands in a row below its own, and the engine. */
const LAYERS = [
  // The browser and the phone, each behind a few functions.
  ['choices', 'phone', 'audio', 'worker', 'reader-worker', 'ez-metrics', 'sheets', 'gestures', 'press', 'glide', 'words/el'],
  ['words/en', 'ez', 'microphone', 'playback', 'photo', 'scores', 'slide'],
  ['words', 'draw'],
  ['names', 'panel'],
  ['about'],
  ['rows'],
  // What the user sees. No screen knows another one.
  ['explain', 'chart-view', 'neume-view', 'library', 'formula-page', 'settings', 'drone', 'updates', 'read'],
  ['sign-panel'],
  ['player'],
  ['main'],
];

const importsOf = (code: string) => [...code.matchAll(/\b(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);

test('every form of import is seen', () => {
  assert.deepEqual(importsOf(`import { a } from 'a';\nimport {\n  b,\n} from "b";\nimport 'c';\nawait import('d');\nexport * from 'e';`),
    ['a', 'b', 'c', 'd', 'e']);
});

test('the parts of the engine import only what they are allowed to, and nothing from a platform', () => {
  for (const file of filesIn('src').filter((f) => f.endsWith('.ts'))) {
    const allowed = ALLOWED[file] ?? ALLOWED[`${posix.dirname(file)}/`];
    assert.ok(allowed, `${file} is not listed`);
    for (const target of importsOf(readFileSync(join(root, file), 'utf8'))) {
      const path = target.startsWith('.') ? posix.join(posix.dirname(file), target) : target;
      assert.ok(allowed.some((a) => (a.endsWith('/') ? path.startsWith(a) : path === a)), `${file} imports ${target}`);
    }
  }
});

test('the screens import only what stands below them', () => {
  const layerOf = (file: string) => LAYERS.findIndex((layer) => layer.includes(file.slice('web/'.length, -'.ts'.length)));
  for (const file of filesIn('web').filter((f) => f.endsWith('.ts') && f !== 'web/build.ts')) {
    assert.ok(layerOf(file) >= 0, `${file} is not listed`);
    for (const target of importsOf(readFileSync(join(root, file), 'utf8'))) {
      assert.ok(target.startsWith('.'), `${file} imports ${target}`);
      const path = posix.join(posix.dirname(file), target);
      assert.ok(path.startsWith('src/') || layerOf(path) < layerOf(file), `${file} imports ${target}`);
    }
  }
});

test('sound made in stretches is the same as sound made at once', () => {
  const played = perform(parseScore(readFileSync(join(root, 'scores/mode1.txt'), 'utf8')));
  for (const instrument of ['violin', 'man', 'athos', 'choir', 'kanonaki'] as const) {
    const chunks = [...renderChunks(played, { instrument })];
    assert.ok(chunks.length > 5);
    assert.ok(chunks.every((c) => c.length <= 2.1 * 44100));
    assert.deepEqual(joinSound(chunks), render(played, { instrument }));
  }
});

test('the built player holds every score and has no TypeScript imports left', () => {
  const out = mkdtempSync(join(tmpdir(), 'byzantine-'));
  try {
    execFileSync(process.execPath, ['--no-warnings', join(root, 'web/build.ts'), out]);
    const index: { file: string }[] = JSON.parse(readFileSync(join(out, 'scores/index.json'), 'utf8'));
    assert.deepEqual(index.map((e) => e.file).sort(), readdirSync(join(root, 'scores')).sort());
    const built = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.js'));
    assert.ok(built.length > 5);
    for (const file of built) assert.doesNotMatch(readFileSync(join(out, file), 'utf8'), /\.ts'/, file);
    execFileSync(process.execPath, ['--no-warnings', join(root, 'web/build.ts'), out]); // its own folder may be written again
  } finally {
    rmSync(out, { recursive: true });
  }
});

test('the build leaves a folder that holds other files alone', () => {
  const out = mkdtempSync(join(tmpdir(), 'byzantine-'));
  try {
    mkdirSync(join(out, 'src'));
    writeFileSync(join(out, 'src/mine.txt'), 'mine');
    assert.throws(() => execFileSync(process.execPath, ['--no-warnings', join(root, 'web/build.ts'), out], { stdio: 'pipe' }), /holds other files/);
    assert.equal(readFileSync(join(out, 'src/mine.txt'), 'utf8'), 'mine');
  } finally {
    rmSync(out, { recursive: true });
  }
});
