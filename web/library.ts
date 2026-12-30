// The panel where the user finds what can be opened.
import { perform } from '../src/engine.ts';
import { SIZES } from '../src/neumes.ts';
import type { Sheet } from '../src/reader/sheet.ts';
import { $, el, radio } from './draw.ts';
import { intervals, modeName } from './names.ts';
import { closePanel, openPanel } from './panel.ts';
import { PRACTICE, entries, plainOf, scoreOf } from './scores.ts';
import type { Entry } from './scores.ts';
import { inLanguage, words } from './words.ts';

/** The hymns of an ἦχος stand under it; the phrases written for practice stand with the scales. */
const shelfOf = ({ mode, practice }: Entry) => (practice ? PRACTICE : mode);

interface Host { open: (entry: Entry) => void; correct: (sheet: Sheet) => void; isokratima: () => void }
let host: Host;
let shelf = 1;
let opened = '';

function row(title: string, small: string, use: () => void, isOpen = false) {
  const button = el('button', 'entry', el('b', '', title), ...small ? [el('small', '', small)] : []);
  button.type = 'button';
  if (isOpen) button.ariaCurrent = 'true';
  button.addEventListener('click', use);
  return el('div', 'row', button);
}
function rowOf(entry: Entry, title = inLanguage(entry.title), small = '') {
  const line = row(title, small, () => { closePanel('choose'); host.open(entry); }, entry.file === opened);
  if (!entry.sheet && (entry.mode === PRACTICE || entry.practice)) return line;
  const more = el('button', 'more', el('span', '', entry.sheet ? '✎' : 'i'));
  more.type = 'button';
  more.ariaLabel = entry.sheet ? words.library.correct(title) : words.library.about(title);
  more.addEventListener('click', () => (entry.sheet ? host.correct(entry.sheet) : void tellAbout(entry)));
  line.append(more);
  return line;
}

const group = (title: string, rows: HTMLElement[]) => [el('h3', '', title), ...rows];

function listShelf() {
  const list = $('list');
  const here = entries().filter((entry) => shelfOf(entry) === shelf);
  if (shelf !== PRACTICE) {
    list.replaceChildren(
      ...here.filter(({ apichima }) => !apichima).map((entry) => rowOf(entry, undefined, entry.sheet ? words.library.fromPhoto : words.styles[entry.style])),
      ...group(words.library.apichimata, SIZES.flatMap((size) => here.filter(({ apichima }) => apichima?.size === size)).map((entry) => rowOf(entry))),
    );
    return;
  }
  const plain = here.filter(({ of, file }) => of === file);
  const withSteps = (entry: Entry) => rowOf(entry, undefined, intervals(perform(entry.score!)));
  list.replaceChildren(
    row(words.page.drone, words.library.drone, host.isokratima),
    ...group(words.library.scales, plain.filter(({ kind }) => kind === 'scale').map(withSteps)),
    ...group(words.library.chroai, plain.filter(({ kind }) => kind === 'chroa').map(withSteps)),
    ...group(words.library.phrases, here.filter(({ practice }) => practice).map((entry) => rowOf(entry, modeName(entry.mode), inLanguage(entry.title)))),
  );
}

/** Where a hymn was read, and what is not certain about it. */
async function tellAbout(entry: Entry) {
  const { source, doubts, tempo, style } = await scoreOf(entry);
  $('about-title').textContent = inLanguage(entry.title);
  $('about-text').replaceChildren(
    el('p', '', words.library.hymn(modeName(entry.mode), words.styles[style], tempo)),
    ...source ? [el('h3', '', words.library.source), el('p', '', `${source.replace('σ.', words.library.page)}.`)] : [],
    el('h3', '', words.library.doubts),
    doubts ? el('ul', '', ...doubts.map((doubt) => el('li', '', inLanguage(doubt)))) : el('p', '', words.library.noDoubts),
    el('p', 'soft', words.library.unheard),
  );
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
