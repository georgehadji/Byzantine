// What one sign means, in plain words: its name, its steps, its beats, and why its pitch moves.
import type { Performance } from '../src/engine.ts';
import { GROUPS } from '../src/neumes.ts';
import type { Cell, PhthoraSign } from '../src/page.ts';
import { THEORIES } from '../src/theories/index.ts';
import type { Family } from '../src/theory.ts';
import { noteText } from './draw.ts';
import { nameOf } from './names.ts';
import { inLanguage, words } from './words.ts';

const say = words.explain;
const { scales, chroai } = THEORIES.committee;
const scaleOf = (family: Family) => inLanguage(Object.values(scales).find(({ signs }) => signs === family)!.label).toLowerCase();

const FRACTIONS: [number, string][] = [[1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1 / 6, '⅙'], [5 / 6, '⅚']];
/** So many beats, such as "1½ χρόνος". */
function beatsInWords(beats: number): string {
  const whole = Math.floor(beats + 1e-6), rest = beats - whole;
  const part = rest < 1e-6 ? '' : FRACTIONS.find(([value]) => Math.abs(value - rest) < 1e-6)?.[1] ?? rest.toFixed(2).replace('0.', say.decimal);
  return say.beats(rest < 1e-6 ? whole : beats, `${whole || ''}${part}`);
}

function phthoraName(sign: PhthoraSign): string {
  if ('chroa' in sign) return inLanguage(chroai[sign.chroa].label);
  return words.neumes.phthora(noteText(sign.note));
}

export interface Explanation { title: string; lines: string[] }

export function explain(sign: Cell, { melody }: Performance): Explanation {
  if (sign.kind === 'martyria') {
    return { title: words.neumes.martyria(noteText(sign.note)), lines: [`${say.arrived(noteText(sign.note))}.`, `${say.scale(scaleOf(sign.family))}.`] };
  }
  const name = nameOf({ kind: 'neume', name: sign.name, signs: sign.signs });
  const title = sign.phthora ? `${name}${sign.signs.length ? ', ' : words.neumes.with}${phthoraName(sign.phthora)}` : name;
  if (!sign.count) return { title, lines: [`${say.silent}.`] };
  const { moves } = GROUPS[sign.name];
  const lines = melody.slice(sign.first, sign.first + sign.count).flatMap((note, i) => {
    const said = [`${noteText(note.name)}: ${say.move(moves[i])}, ${beatsInWords(note.beats)}`];
    if (note.attraction) {
      const where = /§\d+/.exec(note.attractionSource ?? '')?.[0];
      said.push(say.attraction(noteText(note.name), note.attraction, where));
    }
    if (note.accidental) said.push(say.accidental(noteText(note.name), note.accidental));
    return said;
  });
  if (sign.phthora) {
    lines.push('chroa' in sign.phthora ? say.chroa(phthoraName(sign.phthora)) : say.phthora(scaleOf(sign.phthora.family)));
  }
  for (const quality of sign.signs) if (Object.hasOwn(say.qualities, quality)) lines.push(say.qualities[quality]);
  return { title, lines: lines.map((line) => `${line}.`) };
}
