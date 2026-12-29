// Writes the player as plain files the Android app can carry: types stripped, nothing bundled.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const root = new URL('../', import.meta.url);
const out = new URL('android/app/src/main/assets/www/', root);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of ['src/theory', 'src/neumes', 'src/engine', 'src/synth', 'web/player', 'web/worker']) {
  const code = stripTypeScriptTypes(readFileSync(new URL(`${file}.ts`, root), 'utf8'));
  writeFileSync(new URL(`${file.split('/')[1]}.js`, out), code.replace(/(from '\.\/\w+)\.ts'/g, "$1.js'"));
}
for (const file of ['index.html', 'style.css']) cpSync(new URL(`web/${file}`, root), new URL(file, out));
cpSync(new URL('scores/', root), new URL('scores/', out), { recursive: true });
