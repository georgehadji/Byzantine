// The page of the θέσεις: one ἦχος and one kind of melody at a time, sorted by the note they come to rest on.
import { KINDS } from '../src/formulas.ts';
import type { Kind } from '../src/formulas.ts';
import { chosen } from './choices.ts';
import { $, el, radio } from './draw.ts';
import { openPanel } from './panel.ts';
import { group, rowOfFormula } from './rows.ts';
import { entries, find } from './scores.ts';
import { noteText, words } from './words.ts';

let mode = 1;
let kind: Kind = 'heirmologic';

const those = (of: Kind) => entries().flatMap((entry) => (entry.mode === mode && entry.formula?.kind === of ? [{ entry, formula: entry.formula }] : []));

/** The largest group comes first, and in each group the most frequent formula, as in the tables. */
function list() {
  const found = those(kind);
  const groups = [...Map.groupBy(found, ({ formula }) => formula.to)].sort(([, a], [, b]) => b.length - a.length);
  $('formulas-found').textContent = words.formulas.found(found.length);
  $('formula-list').replaceChildren(...groups.flatMap(([to, rows]) =>
    group(words.formulas.endingOn(noteText(to)), rows.map(({ entry, formula }) => rowOfFormula(entry, words.formulas.times(formula.times))))));
}

/** Not every ἦχος has slow heirmologic ones. */
function listKinds() {
  const here = KINDS.map((one) => ({ one, count: those(one).length })).filter(({ count }) => count);
  if (!here.some(({ one }) => one === kind)) kind = 'heirmologic';
  $('formula-kinds').querySelectorAll('label').forEach((label) => label.remove());
  for (const { one, count } of here) {
    const input = radio('formula-kinds', 'formula-kind', words.formulas.kinds[one], one === kind, () => { kind = one; list(); });
    input.nextElementSibling!.append(el('small', '', String(count)));
  }
  list();
}

/** Opens the page at an ἦχος, or where it was left. If a formula of that ἦχος is playing, it is in sight. */
export function openFormulas(at = mode) {
  mode = at;
  const now = find(chosen.file);
  if (now?.formula && now.mode === mode) kind = now.formula.kind;
  $('formula-modes').querySelectorAll('input')[mode - 1].checked = true;
  listKinds();
  openPanel('formulas');
  $('formula-list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}

export function setUpFormulas() {
  words.modes.forEach((name, i) => radio('formula-modes', 'formula-mode', name, false, () => { mode = i + 1; listKinds(); }));
}
