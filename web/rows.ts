// The rows by which a melody is opened, wherever they are listed.
import { perform } from '../src/engine.ts';
import { page } from '../src/page.ts';
import type { Sheet } from '../src/reader/sheet.ts';
import { tellAbout } from './about.ts';
import { choose, chosen } from './choices.ts';
import { el, inLine, svg, write } from './draw.ts';
import { titleOf } from './names.ts';
import { closePanel } from './panel.ts';
import { PRACTICE, find, plainOf } from './scores.ts';
import type { Entry } from './scores.ts';
import { noteText, words } from './words.ts';

interface Host { open: (entry: Entry) => void; correct: (sheet: Sheet) => void }
let host: Host;
export const setUpRows = (given: Host) => { host = given; };

/** Whether this is the melody in the player, or the scale that is practised there. */
function isOpen(entry: Entry) {
  const now = find(chosen.file);
  return !!now && plainOf(now) === entry;
}

export function row(title: string, small: string, use: () => void, isNow = false) {
  const button = el('button', 'entry', write(el('b'), title), ...small ? [write(el('small'), small)] : []);
  button.type = 'button';
  if (isNow) button.ariaCurrent = 'true';
  button.addEventListener('click', use);
  return el('div', 'row', button);
}

const STAR = 'M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1-4.5-4.2 6.1-.8z';
/** Marks a melody as one the user wants at hand. A row stays where it is when the mark goes, so a slip can be undone. */
function starOf({ file }: Entry, title: string) {
  const star = el('button', 'more star');
  star.type = 'button';
  star.ariaLabel = words.library.favourite(title);
  star.dataset.file = file;
  star.ariaPressed = String(chosen.favourites.includes(file));
  svg(svg(star, 'svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }), 'path', { d: STAR });
  star.addEventListener('click', () => {
    const { favourites } = chosen;
    choose({ favourites: favourites.includes(file) ? favourites.filter((one) => one !== file) : [...favourites, file] });
    // It may stand in several lists.
    for (const same of document.querySelectorAll<HTMLElement>('.star')) if (same.dataset.file === file) same.ariaPressed = String(!favourites.includes(file));
  });
  return star;
}

export function rowOf(entry: Entry, title = titleOf(entry), small = '') {
  const line = row(title, small, () => { closePanel('choose'); host.open(entry); }, isOpen(entry));
  const name = [title, small].filter(Boolean).join(', '); // many hymns share a title
  line.append(starOf(entry, name));
  if (!entry.sheet && (entry.mode === PRACTICE || entry.practice)) return line;
  const more = el('button', 'more', el('span', '', entry.sheet ? '✎' : 'i'));
  more.type = 'button';
  more.ariaLabel = entry.sheet ? words.library.correct(name) : words.library.about(name);
  more.addEventListener('click', () => (entry.sheet ? host.correct(entry.sheet) : void tellAbout(entry)));
  line.append(more);
  return line;
}

/** A formula shows its neumes, by which singers know it. */
export function rowOfFormula(entry: Entry, small = '') {
  const line = rowOf(entry, undefined, small), score = entry.score!, played = perform(score);
  const signs = page(score, played).map((sign) => inLine(sign.kind === 'martyria' ? sign : { ...sign, attractions: undefined }, true));
  const neumes = el('span', 'line', ...signs.slice(0, -2), el('span', 'pair', ...signs.slice(-2))); // the last μαρτυρία never stands alone
  neumes.role = 'img';
  neumes.ariaLabel = played.melody.map(({ name }) => noteText(name)).join(' '); // several leave and end alike
  line.querySelector('.entry')!.append(neumes);
  return line;
}

export const group = (title: string, rows: HTMLElement[]) => [el('h3', '', title), ...rows];

/** A group that opens and closes, for a list too long to be seen whole. The heading tells how many it holds. */
export function fold(title: string, rows: HTMLElement[], open: boolean, turned: (open: boolean) => void) {
  const heading = el('summary', '', el('h3', '', title), el('small', '', String(rows.length)));
  const all = el('details', '', heading, ...rows);
  all.open = open;
  all.addEventListener('toggle', () => turned(all.open));
  return all;
}
