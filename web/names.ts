// What things are called: the ἦχοι, the scales by their intervals, and the neumes, whose names serve screen readers too.
import type { Performance } from '../src/engine.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { PRACTICE } from './scores.ts';
import type { Entry } from './scores.ts';
import { inLanguage, noteText, words } from './words.ts';

export const modeName = (mode: number) => (mode === PRACTICE ? words.practiceMode : words.modeNames[mode - 1]);

export const titleOf = ({ title, formula }: Pick<Entry, 'title' | 'formula'>) =>
  (formula ? words.formulas.fromTo(noteText(formula.from), noteText(formula.to)) : inLanguage(title!));

/** The notes from low to high with the μόρια between them. */
export function intervals({ melody }: Performance) {
  const notes = [...new Map(melody.map((n) => [n.moria, n.name]))].sort(([a], [b]) => a - b);
  return notes.map(([moria, name], i) => (i ? `${moria - notes[i - 1][0]} ` : '') + noteText(name)).join(' ');
}

const { whole, parts, signs: signNames, martyria, phthora, rest: restOf, with: joined } = words.neumes;

/** A neume with its signs, or only the signs if it has no name. */
export function nameOf({ kind, name, signs }: Pick<ReadItem, 'kind' | 'name' | 'signs'>): string {
  if (kind === 'martyria') return martyria(noteText(name));
  const rest = /^rest([1-9])$/.exec(name);
  const main = rest ? restOf(Number(rest[1])) : whole[name] ?? name.split('-').map((part) => parts[part] ?? part).join(' ');
  const added = signs.map((sign) => signNames[sign] ?? phthora(noteText(sign.slice(3)))).join(', ');
  const text = [main, added].filter(Boolean).join(joined);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
