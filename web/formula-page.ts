// The page of the θέσεις: one ἦχος and one kind of melody at a time, sorted by the note they come to rest on.
import { KINDS } from '../src/formulas.ts';
import type { Formula } from '../src/formulas.ts';
import { chosen } from './choices.ts';
import { $, el, radio } from './draw.ts';
import { kindOf } from './names.ts';
import { openPanel } from './panel.ts';
import { group, rowOfFormula } from './rows.ts';
import { entries, find } from './scores.ts';
import type { Entry } from './scores.ts';
import { noteText, words } from './words.ts';

let mode = 1;
/** Which of its tables. The branches of an ἦχος, such as λέγετος, have tables of their own. */
let table = 'heirmologic';

interface Found { entry: Entry; formula: Formula }
/** The tables of the ἦχος, from the quickest kind to the slowest, and in each kind the ἦχος itself before its branches. */
const tables = () => [...Map.groupBy(entries().flatMap((entry): Found[] => (entry.mode === mode && entry.formula ? [{ entry, formula: entry.formula }] : [])), ({ formula }) => formula.table)]
  .sort(([, [a]], [, [b]]) => KINDS.indexOf(a.formula.kind) - KINDS.indexOf(b.formula.kind) || Number(!!a.formula.score.branch) - Number(!!b.formula.score.branch));

/** The largest group comes first, and in each group the most frequent formula, as in the tables. Those that leave the scale stand together at the end. */
function list(found: Found[]) {
  const [away, staying] = [true, false].map((leads) => found.filter(({ formula }) => formula.leads === leads));
  const groups = [...Map.groupBy(staying, ({ formula }) => formula.to)].sort(([, a], [, b]) => b.length - a.length)
    .map(([to, rows]) => ({ title: words.formulas.endingOn(noteText(to)), rows }));
  $('formulas-found').textContent = words.formulas.found(found.length);
  $('formula-list').replaceChildren(...[...groups, { title: words.formulas.withPhthora, rows: away }].filter(({ rows }) => rows.length).flatMap(({ title, rows }) =>
    group(title, rows.map(({ entry, formula }) => rowOfFormula(entry, words.formulas.times(formula.times))))));
}

/** The ἦχοι do not all have the same kinds. */
function listKinds() {
  const here = tables();
  if (!here.some(([name]) => name === table)) table = 'heirmologic';
  $('formula-kinds').querySelectorAll('label').forEach((label) => label.remove());
  for (const [name, found] of here) {
    const input = radio('formula-kinds', 'formula-kind', kindOf(found[0].formula), name === table, () => { table = name; list(found); });
    input.nextElementSibling!.append(el('small', '', String(found.length)));
    if (name === table) list(found);
  }
}

/** Opens the page at an ἦχος, or where it was left. If a formula of that ἦχος is playing, it is in sight. */
export function openFormulas(at = mode) {
  mode = at;
  const now = find(chosen.file);
  if (now?.formula && now.mode === mode) table = now.formula.table;
  $('formula-modes').querySelectorAll('input')[mode - 1].checked = true;
  listKinds();
  openPanel('formulas');
  $('formula-list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}

export function setUpFormulas() {
  words.modes.forEach((name, i) => radio('formula-modes', 'formula-mode', name, false, () => { mode = i + 1; listKinds(); }));
}
