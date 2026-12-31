// What stands on the page: the written signs joined with what the engine and the school know about them.
// It says which sign, never how it looks; a neume font decides that.
import type { Performance } from './engine.ts';
import { accidentalFor, parsePhthora } from './neumes.ts';
import type { Score } from './neumes.ts';
import { THEORIES } from './theories/index.ts';
import type { Family } from './theory.ts';

/** A φθορά or χρόα as a sign: which kind, and the note it stands for. */
export type PhthoraSign = { family: Family; note: string } | { chroa: string };

export interface NeumeCell {
  kind: 'neume';
  name: string;
  signs: string[];
  phthora?: PhthoraSign;
  /** Its notes in the melody. A rest has none. */
  first: number;
  count: number;
  syllable?: string;
  /** The έλξεις, which no book prints: the δίεση or ὕφεση that would write each, and which of the group's notes it moves. */
  attractions?: { of: number; sign: string }[];
}
/** `called`: the name the note has in the scale that acts there, if it is another one. The sign under the letter goes by it. */
export interface MartyriaCell { kind: 'martyria'; note: string; called?: string; family: Family }
export type Cell = NeumeCell | MartyriaCell;

/** The page opens with the μαρτυρία of the starting note, as a printed heading does. */
export function page(score: Score, played: Performance): Cell[] {
  const { scales } = THEORIES[played.theory];
  const stations = played.stations.map(({ name, called, scale: { signs: family } }): MartyriaCell =>
    ({ kind: 'martyria', note: name, ...(called === name || family === 'enharmonic' ? {} : { called }), family })); // the enharmonic φθορά leaves the signs as they are
  const home = stations[0].family;
  const cells: Cell[] = [stations.shift()!];
  for (const sign of score.written) {
    if (sign.kind === 'martyria') {
      cells.push(stations.shift()!);
      continue;
    }
    const signs = sign.signs.filter((s) => !s.startsWith('@'));
    const written = sign.signs.filter((s) => s.startsWith('@')).map((s) => parsePhthora(s.slice(1)))[0];
    let phthora: PhthoraSign | undefined;
    if (written?.kind === 'scale') phthora = { family: scales[written.scale].signs, note: written.note };
    else if (written?.kind === 'chroa') phthora = { chroa: written.chroa };
    // The way back to the ἦχος is written with the φθορά of the note that carries it.
    else if (written) phthora = { family: home, note: played.melody[sign.first + sign.count - 1].name };
    const attractions = played.melody.slice(sign.first, sign.first + sign.count).flatMap(({ attraction }, of) =>
      (attraction ? [{ of, sign: accidentalFor(attraction) }] : []));
    cells.push({ ...sign, signs, phthora, ...(attractions.length ? { attractions } : {}) });
  }
  return cells;
}

/** The words of a score, or of a part of it, as running text. */
export const words = ({ written }: Pick<Score, 'written'>) =>
  written.map((s) => (s.kind === 'neume' && s.syllable ? `${s.syllable} ` : '')).join('').replaceAll('- ', '').trim();
