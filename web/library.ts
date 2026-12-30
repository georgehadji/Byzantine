// The panel where the user finds what can be opened.
import { perform } from '../src/engine.ts';
import { KINDS } from '../src/formulas.ts';
import type { Kind } from '../src/formulas.ts';
import { SIZES } from '../src/neumes.ts';
import { page } from '../src/page.ts';
import type { Sheet } from '../src/reader/sheet.ts';
import { $, el, inLine, radio, write } from './draw.ts';
import { intervals, modeName, titleOf } from './names.ts';
import { closePanel, openPanel } from './panel.ts';
import { PRACTICE, entries, plainOf, scoreOf } from './scores.ts';
import type { Entry } from './scores.ts';
import { inLanguage, noteText, words } from './words.ts';

/** The hymns of an ἦχος stand under it; the phrases written for practice stand with the scales. */
const shelfOf = ({ mode, practice }: Entry) => (practice ? PRACTICE : mode);

/** The kinds for which the monastery has lists. The others were found in the books. */
const FROM_LISTS: Kind[] = ['heirmologic', 'sticheraric'];

interface Host { open: (entry: Entry) => void; correct: (sheet: Sheet) => void; isokratima: () => void }
let host: Host;
let shelf = 1;
let opened = '';

function row(title: string, small: string, use: () => void, isOpen = false) {
  const button = el('button', 'entry', write(el('b'), title), ...small ? [write(el('small'), small)] : []);
  button.type = 'button';
  if (isOpen) button.ariaCurrent = 'true';
  button.addEventListener('click', use);
  return el('div', 'row', button);
}
function rowOf(entry: Entry, title = titleOf(entry), small = '') {
  const line = row(title, small, () => { closePanel('choose'); host.open(entry); }, entry.file === opened);
  if (!entry.sheet && (entry.mode === PRACTICE || entry.practice)) return line;
  const more = el('button', 'more', el('span', '', entry.sheet ? '✎' : 'i'));
  more.type = 'button';
  more.ariaLabel = entry.sheet ? words.library.correct(title) : words.library.about(title);
  more.addEventListener('click', () => (entry.sheet ? host.correct(entry.sheet) : void tellAbout(entry)));
  line.append(more);
  return line;
}

/** A formula shows its neumes, by which singers know it. */
function rowOfFormula(entry: Entry) {
  const line = rowOf(entry), score = entry.score!, played = perform(score);
  const signs = page(score, played).map((sign) => inLine(sign.kind === 'martyria' ? sign : { ...sign, attractions: undefined }));
  const neumes = el('span', 'line', ...signs);
  neumes.role = 'img';
  neumes.ariaLabel = played.melody.map(({ name }) => noteText(name)).join(' '); // several leave and end alike
  line.querySelector('.entry')!.append(neumes);
  return line;
}

/** The formulas of one kind, a list that opens. Its rows are drawn only then. */
function foldOf(kind: Kind, found: Entry[]) {
  const fold = el('details', 'fold', el('summary', '', el('b', '', words.formulas.kinds[kind]), el('small', '', String(found.length))));
  const fill = () => { if (fold.children.length === 1) fold.append(...found.map(rowOfFormula)); };
  fold.addEventListener('toggle', fill);
  if (found.some(({ file }) => file === opened)) {
    fold.open = true;
    fill();
  }
  return fold;
}

const group = (title: string, rows: HTMLElement[]) => [el('h3', '', title), ...rows];

function listShelf() {
  const list = $('list');
  const here = entries().filter((entry) => shelfOf(entry) === shelf);
  if (shelf !== PRACTICE) {
    list.replaceChildren(
      ...here.filter(({ apichima, formula }) => !apichima && !formula).map((entry) => rowOf(entry, undefined, entry.sheet ? words.library.fromPhoto : words.styles[entry.style])),
      ...group(words.library.apichimata, SIZES.flatMap((size) => here.filter(({ apichima }) => apichima?.size === size)).map((entry) => rowOf(entry))),
      ...group(words.formulas.title, KINDS.flatMap((kind) => {
        const found = here.filter(({ formula }) => formula?.kind === kind);
        return found.length ? [foldOf(kind, found)] : [];
      })),
    );
    return;
  }
  const plain = here.filter(({ of, file }) => of === file);
  const withSteps = (entry: Entry) => rowOf(entry, undefined, intervals(perform(entry.score!)));
  list.replaceChildren(
    row(words.page.drone, words.library.drone, host.isokratima),
    ...group(words.library.scales, plain.filter(({ kind }) => kind === 'scale').map(withSteps)),
    ...group(words.library.chroai, plain.filter(({ kind }) => kind === 'chroa').map(withSteps)),
    ...group(words.library.phrases, here.filter(({ practice }) => practice).map((entry) => rowOf(entry, modeName(entry.mode), titleOf(entry)))),
  );
}

/** Where a hymn was read, and what is not certain about it. */
async function tellAbout(entry: Entry) {
  const { source, doubts, tempo, style } = await scoreOf(entry);
  write($('about-title'), titleOf(entry));
  $('about-text').replaceChildren(...entry.formula ? [
    el('p', '', words.formulas.what(modeName(entry.mode), words.formulas.kinds[entry.formula.kind])),
    el('p', '', words.formulas.counted(entry.formula.times, entry.formula.pieces)),
    ...FROM_LISTS.includes(entry.formula.kind) ? [el('p', '', words.formulas.syllables)] : [],
    el('h3', '', words.library.source), el('p', '', FROM_LISTS.includes(entry.formula.kind) ? words.formulas.fromLists : words.formulas.fromBooks),
    el('p', 'soft', words.library.unheard),
  ] : [
    el('p', '', words.library.hymn(modeName(entry.mode), words.styles[style], tempo)),
    ...source ? [el('h3', '', words.library.source), write(el('p'), `${source.replace('σ.', words.library.page)}.`)] : [],
    el('h3', '', words.library.doubts),
    doubts ? el('ul', '', ...doubts.map((doubt) => el('li', '', inLanguage(doubt)))) : el('p', '', words.library.noDoubts),
    el('p', 'soft', words.library.unheard),
  ]);
  openPanel('about');
}

/** Opens the panel at what is playing. */
export function openLibrary(entry: Entry) {
  opened = plainOf(entry).file;
  shelf = shelfOf(entry);
  $('modes').querySelectorAll('input')[shelf - 1].checked = true;
  listShelf();
  openPanel('choose');
  $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}

export function setUpLibrary(given: Host) {
  host = given;
  [...words.modes, words.practiceShelf].forEach((name, i) => {
    radio('modes', 'mode', name, false, () => { shelf = i + 1; listShelf(); });
  });
}
