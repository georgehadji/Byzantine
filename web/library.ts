// Everything that can be opened, and the panel where the user finds it.
import { perform } from '../src/engine.ts';
import type { Performance } from '../src/engine.ts';
import { apichimaFor } from '../src/apichima.ts';
import { exercises } from '../src/exercises.ts';
import type { Drill } from '../src/exercises.ts';
import { SIZES, parseScore } from '../src/neumes.ts';
import type { Score, Size } from '../src/neumes.ts';
import type { ScoreEntry } from './build.ts';
import { $, el, noteText } from './draw.ts';
import { closePanel, openPanel } from './panel.ts';
import { allSheets, readSheet } from './sheets.ts';
import type { Sheet } from './sheets.ts';
import { inLanguage, same, words } from './words.ts';

/** Where the exercises stand among the ἦχοι, which are 1 to 8. */
export const PRACTICE = 9;

/** Exercises come from the engine, melodies from files or from photos. */
export interface Entry extends ScoreEntry { score?: Score; of?: string; kind?: 'scale' | 'chroa'; drill?: Drill; sheet?: Sheet }

const load = async (path: string) => {
  const answer = await fetch(new URL(`../scores/${path}`, import.meta.url));
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer;
};
/** A score that was read from a photo stands with the others of its ἦχος. */
const entryOf = (sheet: Sheet): Entry => ({ file: `sheet:${sheet.id}`, title: same(sheet.title), mode: sheet.mode, style: sheet.style, sheet });

const entries: Entry[] = [
  ...await (await load('index.json')).json() as ScoreEntry[],
  ...exercises().map(({ id, ...exercise }): Entry => ({ ...exercise, file: id, mode: PRACTICE, style: exercise.score.style })),
  ...(await allSheets()).filter((sheet) => sheet.lines.length).map(entryOf),
];
export const first = () => entries.find(({ apichima }) => !apichima)!;
export const find = (file: string) => entries.find((entry) => entry.file === file);
export const sheetCount = () => entries.filter(({ sheet }) => sheet).length;
export const drillsOf = ({ of }: Entry) => entries.filter((entry) => entry.drill && entry.of === of);
/** The scale itself, for one of its drills. */
export const plainOf = ({ of, file }: Entry) => find(of ?? file)!;

export function keepSheet(sheet: Sheet): Entry {
  const entry = entryOf(sheet), old = entries.findIndex(({ file }) => file === entry.file);
  if (old < 0) entries.push(entry);
  else entries[old] = entry;
  return entry;
}
export function dropSheet(sheet: Sheet) {
  const old = entries.findIndex(({ file }) => file === entryOf(sheet).file);
  if (old >= 0) entries.splice(old, 1);
}

export async function scoreOf(entry: Entry): Promise<Score> {
  if (entry.sheet) return readSheet(entry.sheet).score;
  return entry.score ??= parseScore(await (await load(entry.file)).text());
}

/** The ἀπήχημα that comes before this melody, if one does. */
export async function apichimaBefore(entry: Entry, size: Size): Promise<{ score: Score; asWritten: boolean } | undefined> {
  if (entry.apichima || entry.practice || entry.mode === PRACTICE) return undefined;
  const found = apichimaFor(entry, size, entries);
  return found && { score: await scoreOf(found.chosen), asWritten: found.asWritten };
}

export const modeName = (mode: number) => (mode === PRACTICE ? words.practiceMode : words.modeNames[mode - 1]);

/** The notes from low to high with the μόρια between them. */
export function intervals({ melody }: Performance) {
  const notes = [...new Map(melody.map((n) => [n.moria, n.name]))].sort(([a], [b]) => a - b);
  return notes.map(([moria, name], i) => (i ? `${moria - notes[i - 1][0]} ` : '') + noteText(name)).join(' ');
}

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
  const here = entries.filter((entry) => shelfOf(entry) === shelf);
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
export function choose(entry: Entry) {
  opened = plainOf(entry).file;
  shelf = shelfOf(entry);
  $('modes').querySelectorAll('input')[shelf - 1].checked = true;
  listShelf();
  openPanel('choose');
  $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}

export function setUpLibrary(given: Host, radio: (group: string, name: string, text: string, checked: boolean, choose: () => void) => HTMLInputElement) {
  host = given;
  [...words.modes, words.practiceShelf].forEach((name, i) => {
    radio('modes', 'mode', name, false, () => { shelf = i + 1; listShelf(); });
  });
}
