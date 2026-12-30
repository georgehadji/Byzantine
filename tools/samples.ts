// Writes listening samples to samples/: for each mode its scale up and down
// (natural intervals), a pause, then the practice phrase with the mode's έλξεις.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { perform } from '../src/engine.ts';
import { parseScore } from '../src/neumes.ts';
import type { Score } from '../src/neumes.ts';
import { SAMPLE_RATE } from '../src/sound.ts';
import { join, render } from '../src/synth.ts';
import type { InstrumentName } from '../src/instruments.ts';
import { toWav } from './wav.ts';

const up = 'oligon '.repeat(6) + 'oligon+klasma ';
const down = 'apostrophos '.repeat(6) + 'apostrophos+dipli';

/** One octave up and down from the base. */
function scaleOf(score: Score): Score {
  const text = `mode: ${score.mode}\nstyle: ${score.style}\ntempo: 132\n---\n`;
  // Β΄ is built on Δι but its scale is printed from Νη (§65).
  return score.mode === 2
    ? parseScore(text.replace('---', 'start: ni\n---') + `ison+klasma ${up}${down}`)
    : parseScore(`${text}ison+klasma ${up}${down}`);
}

const root = new URL('../', import.meta.url);
mkdirSync(new URL('samples/', root), { recursive: true });
for (let mode = 1; mode <= 8; mode++) {
  const score = parseScore(readFileSync(new URL(`scores/mode${mode}.txt`, root), 'utf8'));
  for (const instrument of ['choir', 'violin'] satisfies InstrumentName[]) {
    const joined = join([
      render(perform(scaleOf(score), { attractions: false }), { instrument }),
      new Float32Array(SAMPLE_RATE / 4),
      render(perform(score), { instrument }),
    ]);
    const file = `mode${mode}-${instrument}.wav`;
    writeFileSync(new URL(`samples/${file}`, root), toWav(joined));
    console.log(file, (joined.length / SAMPLE_RATE).toFixed(1) + ' s');
  }
}
