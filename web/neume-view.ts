// The page of neumes with the words under them.
import type { Performance } from '../src/engine.ts';
import { stretched } from '../src/motion.ts';
import type { Score } from '../src/neumes.ts';
import { page } from '../src/page.ts';
import { $, el, inLine, write } from './draw.ts';
import { onGestures, onOwnWay } from './gestures.ts';
import type { Point } from './gestures.ts';
import { glide, isCalm } from './glide.ts';
import { noteText } from './words.ts';

interface Host {
  /** A tap on the neume that carries this note. */
  tapped: (note: number) => void;
  /** A long press on a sign, by its place on the page. */
  held: (sign: number) => void;
  resized: (size: number) => void;
}
let tapped: Host['tapped'];
/** For each note, the neumes that carry it. */
let cells: HTMLElement[] = [];
let signs = new Map<Element, number>();
let offered: HTMLElement[] = [];
/** Where the followed line stands on the page. */
let line = -1;
const sheet = $('page');
const user = onOwnWay(sheet, () => { line = -1; });

/** The letter that opens a hymn, as in the books: large, red, and before the first neume. */
const INITIAL = /^(\P{L}*\p{L}\p{M}*)(.*)$/u;

export interface PageOptions {
  /** Write the names of the notes in place of the words. */
  names: boolean;
  /** Show the δίεση or ὕφεση of every έλξη. */
  attractions: boolean;
  /** The phrases, in beats. Each is offered to a screen reader as one button. */
  phrases: [number, number][];
}

/** The words of a phrase, or its notes if it has none. */
export function wordsOf({ written }: Score, { melody }: Performance, [from, to]: [number, number]): string {
  const inside = written.flatMap((sign) => (sign.kind === 'neume' && sign.count && melody[sign.first].startBeat >= from && melody[sign.first].startBeat < to ? [sign] : []));
  const words = inside.map(({ syllable }) => (syllable ? `${syllable} ` : '')).join('').replaceAll('- ', '').trim();
  return words || inside.flatMap(({ first, count }) => melody.slice(first, first + count).map(({ name }) => noteText(name))).join(' ');
}

export function draw(score: Score, played: Performance, { names, attractions, phrases }: PageOptions) {
  cells = [];
  offered = [];
  signs = new Map();
  line = -1;
  sheet.replaceChildren();
  for (const [at, sign] of page(score, played).entries()) {
    const cell = el('span', 'cell'), syllable = el('span', 'syllable');
    syllable.ariaHidden = 'true';
    cell.append(inLine(attractions || sign.kind === 'martyria' ? sign : { ...sign, attractions: undefined }), syllable);
    signs.set(cell, at);
    if (sign.kind === 'martyria') { // never alone at the start of a line
      const before = sheet.lastElementChild;
      const pair = el('span', 'pair');
      before?.replaceWith(pair);
      pair.append(...before ? [before] : [], cell);
      if (!before) sheet.append(pair);
      continue;
    }
    const notes = played.melody.slice(sign.first, sign.first + sign.count);
    write(syllable, names ? notes.map(({ name }) => noteText(name)).join(' ') : sign.syllable ?? '');
    if (!names && sign.syllable === '') syllable.classList.add('held');
    for (let i = 0; i < sign.count; i++) cells[sign.first + i] = cell;
    sheet.append(cell);
  }
  if (!names) openWithInitial();
  for (const phrase of phrases) {
    const first = played.melody.findIndex(({ startBeat }) => startBeat >= phrase[0]);
    if (first < 0) continue;
    const button = write(el('button', 'phrase'), wordsOf(score, played, phrase)) as HTMLButtonElement;
    button.type = 'button';
    button.tabIndex = offered.length ? -1 : 0;
    offered.push(button);
    button.addEventListener('click', (event) => { event.stopPropagation(); tapped(first); });
    cells[first].append(button);
  }
}

function openWithInitial() {
  const first = cells[0], syllable = first?.querySelector<HTMLElement>('.syllable'), [, letter, rest] = INITIAL.exec(syllable?.textContent ?? '') ?? [];
  if (!letter) return;
  const initial = write(el('span', 'initial'), letter);
  initial.ariaHidden = 'true';
  syllable!.textContent = rest === '-' ? '' : rest;
  const pair = el('span', 'pair opening'), before = first.previousElementSibling;
  first.replaceWith(pair);
  pair.append(...before ? [before] : [], initial, first);
}

/** Lights one note in place of another. */
export function light(note: number, before: number) {
  cells[before]?.classList.remove('now');
  cells[note]?.classList.add('now');
}

/** Shades the notes that will be repeated. */
export function shade(isIn: (note: number) => boolean) {
  cells.forEach((cell, note) => cell.classList.toggle('part', isIn(note)));
}

/** Marks how the singer reached a note: a tick, or an arrow to where the voice should have gone. */
export function mark(note: number, how: 'reached' | 'near' | 'missed' | undefined, arrow = '') {
  const cell = cells[note];
  if (!cell) return;
  if (!how) { delete cell.dataset.sung; delete cell.dataset.arrow; return; }
  // Of several notes on one neume the worst one shows.
  const order = ['reached', 'near', 'missed'];
  if (cell.dataset.sung && order.indexOf(cell.dataset.sung) > order.indexOf(how)) return;
  cell.dataset.sung = how;
  cell.dataset.arrow = how === 'reached' ? '✓' : arrow;
}
export const clearMarks = () => cells.forEach((_, note) => mark(note, undefined));

/** Keeps the line that is sung in the upper part of the page, unless the user has turned to another part of it. */
export function follow(note: number) {
  const cell = cells[note];
  if (!cell || line === cell.offsetTop || user.looks()) return;
  line = cell.offsetTop;
  const top = Math.max(0, line - sheet.offsetTop - sheet.clientHeight / 4);
  sheet.scrollTo({ top, behavior: isCalm() ? 'instant' : 'smooth' });
}

/** The user asked for a place in the melody, so the page goes there again. */
export const lookAgain = () => user.over();

/** The size is a share of the usual one. The neume in the middle of the page stays there. */
export function resize(size: number) {
  const height = sheet.scrollHeight;
  const middle = sheet.scrollTop + sheet.clientHeight / 2;
  sheet.style.setProperty('--size', String(size));
  if (sheet.scrollTop) sheet.scrollTop = (middle * sheet.scrollHeight) / height - sheet.clientHeight / 2;
  line = -1;
}

/** With a keyboard the page is one stop on the way to the buttons; the arrows go from phrase to phrase in it. */
function walkWithKeys() {
  const ways: Record<string, (at: number) => number> = {
    ArrowRight: (at) => at + 1, ArrowDown: (at) => at + 1, ArrowLeft: (at) => at - 1, ArrowUp: (at) => at - 1, Home: () => 0, End: () => offered.length - 1,
  };
  sheet.addEventListener('keydown', (event) => {
    const at = offered.indexOf(event.target as HTMLElement), way = ways[event.key];
    if (at < 0 || !way) return;
    event.preventDefault();
    offered[Math.min(offered.length - 1, Math.max(0, way(at)))].focus();
  });
  sheet.addEventListener('focusin', ({ target }) => {
    if (offered.includes(target as HTMLElement)) for (const button of offered) button.tabIndex = button === target ? 0 : -1;
  });
}

/** Resizes the page and keeps under the fingers the neume they came down on. */
function resizeAround({ x, y }: Point) {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('.cell');
  const { top = 0, height = 1 } = cell?.getBoundingClientRect() ?? {}, within = (y - top) / height;
  return (size: number, at: Point) => {
    resize(size);
    if (!cell) return;
    const now = cell.getBoundingClientRect();
    sheet.scrollTop += now.top + within * now.height - at.y;
  };
}

export function setUpPage(host: Host, [smallest, largest]: [number, number]) {
  walkWithKeys();
  tapped = host.tapped;
  const cellAt = (target: Element) => target.closest<HTMLElement>('.cell');
  const sizeNow = () => Number(sheet.style.getPropertyValue('--size') || 1);
  /** A spring counts in pixels, so a size is counted in thousandths. */
  const FINE = 1000;
  let springTo = resize;
  const back = glide((at) => springTo(at / FINE));
  onGestures(sheet, {
    tap(target) {
      const note = cells.indexOf(cellAt(target)!);
      if (note >= 0) host.tapped(note);
    },
    hold(target) {
      const cell = cellAt(target), sign = signs.get(cell!);
      if (sign === undefined || !cell) return false;
      host.held(sign);
      return true;
    },
    pinch(start) {
      back.hold(sizeNow() * FINE); // it may still be on its way back from the last one
      const before = sizeNow(), around = resizeAround(start);
      let fingers = start;
      springTo = (size) => around(size, fingers);
      return {
        by(share, at) {
          fingers = at;
          const wanted = before * share, room = 1; // past the limits it follows less and less
          around(wanted > largest ? largest + stretched(wanted - largest, room) : wanted < smallest ? smallest - stretched(smallest - wanted, room / 2) : wanted, at);
        },
        end() {
          const size = sizeNow(), end = Math.min(largest, Math.max(smallest, size));
          if (size === end || isCalm()) { host.resized(end); return; }
          back.hold(size * FINE);
          back.to(end * FINE, { then: () => host.resized(end) });
        },
      };
    },
  });
}
