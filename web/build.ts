// Writes the player into a folder as plain files that any app shell can show: types stripped, nothing bundled.
// Usage: node web/build.ts <folder>
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseScore } from '../src/neumes.ts';
import type { ScoreEntry } from './scores.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = process.argv[2];
if (!out) throw new Error('Name the folder to write to');
// The index marks a folder as ours. Any other folder may hold someone's own src/.
if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'scores', 'index.json'))) {
  throw new Error(`${out} already holds other files; name a new or empty folder`);
}

const index = readdirSync(join(root, 'scores')).filter((file) => file.endsWith('.txt')).map((file): ScoreEntry => {
  const { title, titleEn, mode, style, genre, practice, apichima } = parseScore(readFileSync(join(root, 'scores', file), 'utf8'));
  return { file, title: { el: title, en: titleEn ?? title }, mode, style, genre, practice, apichima };
});
for (const part of ['src', 'web', 'scores']) rmSync(join(out, part), { recursive: true, force: true });
cpSync(join(root, 'scores'), join(out, 'scores'), { recursive: true });
writeFileSync(join(out, 'scores', 'index.json'), JSON.stringify(index));
// One file for all the tables of formulas, so that the app opens one and not dozens.
const tables = readdirSync(join(root, 'formulas')).sort().map((file) => readFileSync(join(root, 'formulas', file), 'utf8'));
writeFileSync(join(out, 'scores', 'formulas.json'), JSON.stringify(tables));

const files = ['src', 'web'].flatMap((dir) =>
  readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' }).map((file) => join(dir, file)));
for (const file of files) {
  if (file === join('web', 'build.ts')) continue;
  mkdirSync(dirname(join(out, file)), { recursive: true });
  if (/\.(html|css|ttf|woff2|txt)$/.test(file)) cpSync(join(root, file), join(out, file));
  if (!file.endsWith('.ts')) continue;
  const code = stripTypeScriptTypes(readFileSync(join(root, file), 'utf8'));
  writeFileSync(join(out, file.replace(/ts$/, 'js')), code.replace(/('\.{1,2}\/[^']+)\.ts'/g, "$1.js'"));
}

