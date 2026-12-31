// What the engine makes of a score, for melodies.py: its μαρτυρίες in their scales, its last note, and whether that rests on the ἴσον.
import { readFileSync } from 'node:fs';
import { perform } from '../../src/engine.ts';
import { parseScore } from '../../src/neumes.ts';
import { page } from '../../src/page.ts';

const score = parseScore(readFileSync(process.argv[2], 'utf8'));
const played = perform(score);
const last = played.melody.at(-1)!;
const stations = page(score, played).flatMap((cell) => (cell.kind === 'martyria' ? [{ note: cell.note, called: cell.called ?? cell.note, family: cell.family }] : [])).slice(1);
console.log(JSON.stringify({ stations, last: last.name, rests: last.moria === played.ison.at(-1)!.moria }));
