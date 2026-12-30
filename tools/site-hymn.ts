// Makes what page 13 of the site needs: the hymn in every voice, and when and where on the printed page each neume sounds.
// Usage: node tools/site-hymn.ts, after a change of the engine or of site/images/page-13.webp. Needs ffmpeg.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { perform } from '../src/engine.ts';
import { INSTRUMENTS } from '../src/instruments.ts';
import type { InstrumentName } from '../src/instruments.ts';
import { parseScore } from '../src/neumes.ts';
import { layOut } from '../src/reader/layout.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { BASELINE, UNIT, findLines } from '../src/reader/lines.ts';
import { findSigns } from '../src/reader/signs.ts';
import { render } from '../src/synth.ts';
import { toWav } from './wav.ts';

const root = new URL('../', import.meta.url), site = new URL('site/', root);
const [width, height] = [1840, 1500]; // of site/images/page-13.webp

function ffmpeg(args: string[], input?: Buffer): Buffer {
  const { status, stdout, stderr } = spawnSync('ffmpeg', ['-v', 'error', ...args, 'pipe:1'], { input, cwd: site, maxBuffer: 1e9 });
  if (status !== 0) throw new Error(`ffmpeg: ${stderr}`);
  return stdout;
}

const score = parseScore(readFileSync(new URL('scores/mode1-apolytikion.txt', root), 'utf8'));
const played = perform(score);
const written = score.written.filter((item) => item.kind === 'neume');

// Where the reader sees each neume, as shares of the picture.
const data = new Uint8Array(ffmpeg(['-i', 'images/page-13.webp', '-f', 'rawvideo', '-pix_fmt', 'gray']));
if (data.length !== width * height) throw new Error('page-13.webp has another size');
interface Seen { item: ReadItem; line: number; box: number[] }
const seen: Seen[] = findLines({ width, height, data }).flatMap(({ image, place }, line) =>
  layOut(findSigns(image)).filter((item) => item.kind === 'neume').map((item) => (
    { item, line, box: [...place(item.from * UNIT, BASELINE - 46), ...place(item.to * UNIT, BASELINE + 62)] }
  )));

// The reader may split a neume or see one too many, so the two lists are laid side by side at the least cost.
const unlike = (a: string, b: string) => (a === b ? 0 : a.includes(b) || b.includes(a) ? 0.5 : 1.2);
const cost = Array.from({ length: written.length + 1 }, (_, i) => Array.from({ length: seen.length + 1 }, (_, j) => (i && j ? 0 : i + j)));
const met = (i: number, j: number) => cost[i - 1][j - 1] + unlike(written[i - 1].name, seen[j - 1].item.name);
for (let i = 1; i <= written.length; i++) {
  for (let j = 1; j <= seen.length; j++) cost[i][j] = Math.min(met(i, j), cost[i - 1][j] + 1, cost[i][j - 1] + 1);
}
const places: Seen[] = [];
for (let i = written.length, j = seen.length; i > 0;) {
  if (j > 0 && cost[i][j] === met(i, j)) places[--i] = seen[--j];
  else if (j > 0 && cost[i][j] === cost[i][j - 1] + 1) j--;
  else throw new Error(`The reader did not see neume ${i}, ${written[i - 1].name}`);
}

const short = (n: number, digits: number) => Number(n.toFixed(digits));
const neumes = written.map(({ first }, i) => {
  const { line, box: [left, top, right, bottom] } = places[i];
  return [short((played.melody[first].startBeat * 60) / played.tempo, 2), line,
    ...[left, top, right - left, bottom - top].map((share) => short(share * 100, 2))];
});
writeFileSync(new URL('page-13.json', site), JSON.stringify(neumes));
console.log(`${neumes.length} neumes, ${((played.beats * 60) / played.tempo).toFixed(1)} s`);

mkdirSync(new URL('audio/', site), { recursive: true });
for (const instrument of (Object.keys(INSTRUMENTS) as InstrumentName[]).filter((name) => 'label' in INSTRUMENTS[name])) {
  const mp3 = ffmpeg(['-i', 'pipe:0', '-ac', '1', '-b:a', '72k', '-f', 'mp3'], toWav(render(played, { instrument })));
  writeFileSync(new URL(`audio/${instrument}.mp3`, site), mp3);
  console.log(`${instrument}.mp3`, `${Math.round(mp3.length / 1000)} kB`);
}
