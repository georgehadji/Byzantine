// The θέσεις: short formulas that a kind of hymn is made of, each written as one row of a table. See docs/formulas.md.
import { parseScore } from './neumes.ts';
import type { Score } from './neumes.ts';

/**
 * The kinds of melody that the formulas are sorted by, from the quickest to the slowest. Finer than the styles of the theory: the scales and
 * έλξεις of a quick or a slow heirmologic melody are those of its style.
 */
export const KINDS = ['syntomon', 'heirmologic', 'slow-heirmologic', 'sticheraric', 'papadic'] as const;
export type Kind = (typeof KINDS)[number];

export interface Formula {
  /** Its number in the table, which it keeps when the table grows: the user's favourites are known by it. */
  number: number;
  kind: Kind;
  /** The note it leaves from and the one it comes to rest on. */
  from: string;
  to: string;
  /** How often it was found, and in how many of the pieces that were counted. */
  times: number;
  pieces: number;
  score: Score;
}

/** A header as in a score with the kind as well, then rows of `number | times pieces | from | neumes | syllables`. */
export function parseFormulas(text: string): Formula[] {
  const [header, body = ''] = text.split(/^---\s*$/m);
  const name = /^kind: (.*)$/m.exec(header)?.[1], kind = KINDS.find((known) => known === name);
  if (!kind) throw new Error(`Unknown kind of formulas "${name}"`);
  const head = header.replace(/^kind: .*\n/m, '');
  return body.replace(/#.*$/gm, '').split('\n').filter((line) => line.trim()).map((line) => {
    const [number, counts, from, neumes, syllables, ...extra] = line.split('|').map((part) => part.trim());
    const [times, pieces] = (counts ?? '').split(' ').map(Number);
    const to = /\[(\S+)\]$/.exec(neumes ?? '')?.[1];
    if (!(Number(number) >= 1 && pieces >= 1 && times >= pieces) || !syllables || !to || extra.length) throw new Error(`Bad formula "${line.trim()}"`);
    return { number: Number(number), kind, from, to, times, pieces, score: parseScore(`${head}\nstart: ${from}\n---\n${neumes}\n> ${syllables}`) };
  });
}
