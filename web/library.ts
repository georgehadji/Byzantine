// Everything that can be opened, and the panel where the user finds it.
import { perform } from '../src/engine.ts';
import type { Performance } from '../src/engine.ts';
import { exercises } from '../src/exercises.ts';
import type { Drill } from '../src/exercises.ts';
import { parseScore } from '../src/neumes.ts';
import type { Score } from '../src/neumes.ts';
import type { ScoreEntry } from './build.ts';
import { $, MODE_NAMES, STYLE_NAMES, el, greek } from './draw.ts';
import { closePanel, openPanel } from './panel.ts';
import { allSheets, readSheet } from './sheets.ts';
import type { Sheet } from './sheets.ts';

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
const entryOf = (sheet: Sheet): Entry => ({ file: `sheet:${sheet.id}`, title: sheet.title, mode: sheet.mode, style: sheet.style, sheet });

const entries: Entry[] = [
  ...await (await load('index.json')).json() as ScoreEntry[],
  ...exercises().map(({ id, ...exercise }): Entry => ({ ...exercise, file: id, mode: PRACTICE, style: exercise.score.style })),
  ...(await allSheets()).filter((sheet) => sheet.lines.length).map(entryOf),
];
export const first = () => entries[0];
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

export const modeName = (mode: number) => (mode === PRACTICE ? 'Εξάσκηση' : mode === 7 ? 'Ήχος Βαρύς' : `Ήχος ${MODE_NAMES[mode - 1]}`);

/** The notes from low to high with the μόρια between them. */
export function intervals({ melody }: Performance) {
  const notes = [...new Map(melody.map((n) => [n.moria, n.name]))].sort(([a], [b]) => a - b);
  return notes.map(([moria, name], i) => (i ? `${moria - notes[i - 1][0]} ` : '') + greek(name)).join(' ');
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
function rowOf(entry: Entry, title = entry.title, small = '') {
  const line = row(title, small, () => { closePanel('choose'); host.open(entry); }, entry.file === opened);
  if (!entry.sheet && (entry.mode === PRACTICE || entry.practice)) return line;
  const more = el('button', 'more', el('span', '', entry.sheet ? '✎' : 'i'));
  more.type = 'button';
  more.ariaLabel = `${entry.sheet ? 'Διόρθωση' : 'Πληροφορίες'}: ${title}`;
  more.addEventListener('click', () => (entry.sheet ? host.correct(entry.sheet) : void tellAbout(entry)));
  line.append(more);
  return line;
}

function listShelf() {
  const list = $('list');
  const here = entries.filter((entry) => shelfOf(entry) === shelf);
  if (shelf !== PRACTICE) {
    list.replaceChildren(...here.map((entry) => rowOf(entry, entry.title, entry.sheet ? 'από φωτογραφία' : STYLE_NAMES[entry.style])));
    return;
  }
  const plain = here.filter(({ of, file }) => of === file);
  const group = (title: string, rows: HTMLElement[]) => [el('h3', '', title), ...rows];
  const withSteps = (entry: Entry) => rowOf(entry, entry.title, intervals(perform(entry.score!)));
  list.replaceChildren(
    row('Ισοκράτημα', 'Ένας φθόγγος που κρατιέται, για να ψάλλετε επάνω του', host.isokratima),
    ...group('Κλίμακες', plain.filter(({ kind }) => kind === 'scale').map(withSteps)),
    ...group('Χρόες', plain.filter(({ kind }) => kind === 'chroa').map(withSteps)),
    ...group('Μία φράση σε κάθε ήχο', here.filter(({ practice }) => practice).map((entry) => rowOf(entry, `${modeName(entry.mode)}${/λεγέτου/.test(entry.title) ? ' (λέγετος)' : ''}`))),
  );
}

/** Where a hymn was read, and what is not certain about it. */
async function tellAbout(entry: Entry) {
  const { source, doubts, tempo, style } = await scoreOf(entry);
  $('about-title').textContent = entry.title;
  $('about-text').replaceChildren(
    el('p', '', `${modeName(entry.mode)}, ${STYLE_NAMES[style]}, ${tempo} χρόνοι το λεπτό.`),
    ...source ? [el('h3', '', 'Από πού διαβάστηκε'), el('p', '', `${source}.`)] : [],
    el('h3', '', 'Αμφίβολα σημεία'),
    doubts ? el('ul', '', ...doubts.map((doubt) => el('li', '', doubt))) : el('p', '', 'Κανένα σημείο της τυπωμένης σελίδας δεν έμεινε αμφίβολο.'),
    el('p', 'soft', 'Δεν το έχει ακούσει ακόμη ψάλτης.'),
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
  [...MODE_NAMES, 'Εξάσκηση: κλίμακες και χρόες'].forEach((name, i) => {
    radio('modes', 'mode', name, false, () => { shelf = i + 1; listShelf(); });
  });
}
