// The θέσεις: short formulas that a kind of hymn is made of, each written as one row of a table. See docs/formulas.md.
import { parseScore } from './neumes.ts';
import type { Score } from './neumes.ts';

/**
 * The kinds of melody that the formulas are sorted by, from the quickest to the slowest. Finer than the styles of the theory: the scales and
 * έλξεις of a quick or a slow heirmologic melody are those of its style.
 */
export const KINDS = ['syntomon', 'heirmologic', 'slow-heirmologic', 'sticheraric', 'papadic'] as const;
export type Kind = (typeof KINDS)[number];
/** Where the formulas of a table come from: ready lists, melodies in which the app found what comes back, or both. */
export const ORIGINS = ['lists', 'books', 'both'] as const;
export type Origin = (typeof ORIGINS)[number];

export interface Formula {
  /** Its number in the table, which it keeps when the table grows: the user's favourites are known by it. */
  number: number;
  kind: Kind;
  origin: Origin;
  /** What tells its table from the others of the ἦχος: its kind, and the branch of the ἦχος if it is of one. */
  table: string;
  /** Whether a φθορά in it leads to another scale. */
  leads: boolean;
  /** The note it leaves from and the one it comes to rest on. */
  from: string;
  to: string;
  /** How often it was found, and in how many of the pieces that were counted. Of a branch some come from its list alone: 0. */
  times: number;
  pieces: number;
  score: Score;
}

const told = (kind: Kind, score: Score): Pick<Formula, 'kind' | 'table' | 'leads' | 'score'> =>
  ({ kind, table: score.branch ? `${kind}-${score.branch}` : kind, leads: score.items.some((item) => item.kind === 'note' && item.phthora), score });

/** A header as in a score with the kind and the origin as well, then rows of `number | times pieces | from | neumes | syllables`. */
export function parseFormulas(text: string): Formula[] {
  const [header, body = ''] = text.split(/^---\s*$/m);
  const field = <T extends string>(key: string, known: readonly T[]): T => {
    const name = new RegExp(`^${key}: (.*)$`, 'm').exec(header)?.[1], found = known.find((one) => one === name);
    if (!found) throw new Error(`Unknown ${key} of formulas "${name}"`);
    return found;
  };
  const kind = field('kind', KINDS), origin = field('origin', ORIGINS);
  const head = header.replace(/^(kind|origin): .*\n/gm, '');
  return body.replace(/#.*$/gm, '').split('\n').filter((line) => line.trim()).map((line) => {
    const [number, counts, from, neumes, syllables, ...extra] = line.split('|').map((part) => part.trim());
    const [times, pieces] = (counts ?? '').split(' ').map(Number);
    const to = /\[(\S+)\]$/.exec(neumes ?? '')?.[1];
    if (!(Number(number) >= 1 && times >= pieces && pieces >= (times ? 1 : 0)) || !syllables || !to || extra.length) throw new Error(`Bad formula "${line.trim()}"`);
    return { number: Number(number), origin, from, to, times, pieces, ...told(kind, parseScore(`${head}\nstart: ${from}\n---\n${neumes}\n> ${syllables}`)) };
  });
}
