// The θέσεις: short formulas that a kind of hymn is made of, each written as one row of a table. See docs/formulas.md.
import { parseScore } from './neumes.ts';
import type { Score } from './neumes.ts';

export interface Formula {
  /** The note it leaves from and the one it comes to rest on. */
  from: string;
  to: string;
  /** How often it was found, and in how many of the scores that were counted. */
  times: number;
  scores: number;
  score: Score;
}

/** A header as in a score, then rows of `times scores | from | neumes | syllables`. */
export function parseFormulas(text: string): Formula[] {
  const [head, body = ''] = text.split(/^---\s*$/m);
  return body.replace(/#.*$/gm, '').split('\n').filter((line) => line.trim()).map((line) => {
    const [counts, from, neumes, syllables, ...extra] = line.split('|').map((part) => part.trim());
    const [times, scores] = counts.split(' ').map(Number);
    const to = /\[(\S+)\]$/.exec(neumes ?? '')?.[1];
    if (!(scores >= 1 && times >= scores) || !syllables || !to || extra.length) throw new Error(`Bad formula "${line.trim()}"`);
    return { from, to, times, scores, score: parseScore(`${head}\nstart: ${from}\n---\n${neumes}\n> ${syllables}`) };
  });
}
