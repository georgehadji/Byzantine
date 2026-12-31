// What things are called: the ἦχοι, the scales by their intervals, and the neumes, whose names serve screen readers too.
import type { Performance } from '../src/engine.ts';
import type { Formula } from '../src/formulas.ts';
import { moriaOf, restBeats } from '../src/neumes.ts';
import { DRONE_SIGNS } from '../src/reader/score.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { DEFAULT_THEORY, THEORIES } from '../src/theories/index.ts';
import { PRACTICE } from './scores.ts';
import type { Entry } from './scores.ts';
import { inLanguage, noteText, words } from './words.ts';

const { chroai, branches } = THEORIES[DEFAULT_THEORY];

export const modeName = (mode: number) => (mode === PRACTICE ? words.practiceMode : words.modeNames[mode - 1]);

/** The kind of melody that a formula belongs to, with the branch of its ἦχος. */
export function kindOf({ kind, score: { mode, branch } }: Formula): string {
  const name = words.formulas.kinds[kind];
  return branch ? `${name}, ${inLanguage(branches[mode][branch].label).toLowerCase()}` : name;
}

export const titleOf = ({ title, formula }: Pick<Entry, 'title' | 'formula'>) =>
  (formula ? words.formulas.fromTo(noteText(formula.from), noteText(formula.to)) : inLanguage(title!));

/** The notes from low to high with the μόρια between them. */
export function intervals({ melody }: Performance) {
  const notes = [...new Map(melody.map((n) => [n.moria, n.name]))].sort(([a], [b]) => a - b);
  return notes.map(([moria, name], i) => (i ? `${moria - notes[i - 1][0]} ` : '') + noteText(name)).join(' ');
}

const { whole, parts, signs: signNames, martyria, phthora, accidental, drone, rest: restOf, with: joined } = words.neumes;

function signName(sign: string): string {
  if (Object.hasOwn(signNames, sign)) return signNames[sign];
  if (Object.hasOwn(chroai, sign)) return inLanguage(chroai[sign].label).toLowerCase();
  const moria = moriaOf(sign);
  if (moria) return accidental(moria);
  const note = noteText(sign.slice(sign.indexOf('-') + 1)); // of `drone-di` or `ph-di`
  return DRONE_SIGNS.includes(sign) ? drone(note) : phthora(note);
}

/** A neume with its signs, or only the signs if it has no name. */
export function nameOf({ kind, name, signs }: Pick<ReadItem, 'kind' | 'name' | 'signs'>): string {
  if (kind === 'martyria') return martyria(noteText(name));
  const rest = restBeats(name);
  const main = rest ? restOf(rest) : whole[name] ?? name.split('-').map((part) => parts[part] ?? part).join(' ');
  const added = signs.map(signName).join(', ');
  const text = [main, added].filter(Boolean).join(joined);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
