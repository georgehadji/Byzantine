// The page of neumes with the words under them.
import type { Performance } from '../src/engine.ts';
import type { Score } from '../src/neumes.ts';
import { page } from '../src/page.ts';
import type { Cell } from '../src/page.ts';
import { $, drawingOf, el, noteText, placeDrawing, svg } from './draw.ts';

/** What a line of neumes shows of the font, in ems over its baseline. A few high leaps reach into the white above. */
const PAGE_TOP = 1.82, PAGE_BOTTOM = 0.34;
const HOLD_MS = 450;
/** A finger that moves further than this is scrolling. */
const STILL = 10;

interface Host {
  /** A tap on the neume that carries this note. */
  tapped: (note: number) => void;
  /** A long press on a sign. */
  held: (sign: Cell) => void;
  resized: (size: number) => void;
}
let host: Host;
/** For each note, the neumes that carry it. */
let cells: HTMLElement[] = [];
let signs = new Map<Element, Cell>();
/** Where the followed line stands on the page. */
let line = -1;
const sheet = $('page');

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
  signs = new Map();
  line = -1;
  sheet.replaceChildren();
  for (const sign of page(score, played)) {
    const cell = el('span', 'cell'), syllable = el('span', 'syllable');
    const drawing = drawingOf(attractions || sign.kind === 'martyria' ? sign : { ...sign, attractions: undefined });
    const picture = svg(cell, 'svg', { class: 'signs', width: `${drawing.width}em`, height: `${PAGE_TOP - PAGE_BOTTOM}em` });
    placeDrawing(picture, drawing, 0, PAGE_TOP, 1, 'em');
    for (const part of [picture, syllable]) part.ariaHidden = 'true';
    cell.append(syllable);
    signs.set(cell, sign);
    if (sign.kind === 'martyria') { // never alone at the start of a line
      const before = sheet.lastElementChild;
      const pair = el('span', 'pair');
      before?.replaceWith(pair);
      pair.append(...before ? [before] : [], cell);
      if (!before) sheet.append(pair);
      continue;
    }
    const notes = played.melody.slice(sign.first, sign.first + sign.count);
    syllable.textContent = names ? notes.map(({ name }) => noteText(name)).join(' ') : sign.syllable ?? '';
    if (!names && sign.syllable === '') syllable.classList.add('held');
    for (let i = 0; i < sign.count; i++) cells[sign.first + i] = cell;
    sheet.append(cell);
  }
  for (const phrase of phrases) {
    const first = played.melody.findIndex(({ startBeat }) => startBeat >= phrase[0]);
    if (first < 0) continue;
    const button = el('button', 'phrase', wordsOf(score, played, phrase));
    button.type = 'button';
    button.addEventListener('click', (event) => { event.stopPropagation(); host.tapped(first); });
    cells[first].append(button);
  }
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

/** Keeps the line that is sung in the upper part of the page. */
export function follow(note: number) {
  const cell = cells[note];
  if (!cell || line === cell.offsetTop) return;
  line = cell.offsetTop;
  const top = Math.max(0, line - sheet.offsetTop - sheet.clientHeight / 4);
  sheet.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}

/** The size is a share of the usual one. The neume in the middle of the page stays there. */
export function resize(size: number) {
  const height = sheet.scrollHeight;
  const middle = sheet.scrollTop + sheet.clientHeight / 2;
  sheet.style.setProperty('--size', String(size));
  if (sheet.scrollTop) sheet.scrollTop = (middle * sheet.scrollHeight) / height - sheet.clientHeight / 2;
  line = -1;
}

export function setUpPage(given: Host, [smallest, largest]: [number, number]) {
  host = given;
  let waiting: ReturnType<typeof setTimeout> | undefined, at = { x: 0, y: 0 };
  /** The click that ends a long press is not a tap. */
  let wasHeld = false;
  const signAt = (event: Event) => (event.target as Element).closest('.cell');
  const hold = (cell: Element | null) => {
    const sign = cell && signs.get(cell);
    if (!sign || wasHeld) return;
    wasHeld = true;
    host.held(sign);
  };
  const letGo = () => clearTimeout(waiting);
  sheet.addEventListener('pointerdown', (event) => {
    letGo();
    wasHeld = false;
    if (!event.isPrimary || event.button) return;
    at = { x: event.clientX, y: event.clientY };
    waiting = setTimeout(hold, HOLD_MS, signAt(event));
  });
  sheet.addEventListener('pointermove', ({ clientX, clientY }) => { if (Math.hypot(clientX - at.x, clientY - at.y) > STILL) letGo(); });
  for (const end of ['pointerup', 'pointercancel', 'scroll']) sheet.addEventListener(end, letGo);
  sheet.addEventListener('contextmenu', (event) => { event.preventDefault(); letGo(); hold(signAt(event)); });
  sheet.addEventListener('click', (event) => {
    if (wasHeld) { wasHeld = false; return; }
    const note = cells.indexOf(signAt(event) as HTMLElement);
    if (note >= 0) host.tapped(note);
  });

  // Two fingers change the size.
  let pinch: { apart: number; size: number } | undefined;
  const apart = ({ touches: [a, b] }: TouchEvent) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const sizeNow = () => Number(sheet.style.getPropertyValue('--size') || 1);
  sheet.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 2) return;
    letGo();
    wasHeld = true;
    event.preventDefault();
    pinch = { apart: apart(event), size: sizeNow() };
  }, { passive: false });
  sheet.addEventListener('touchmove', (event) => {
    if (!pinch || event.touches.length !== 2) return;
    event.preventDefault();
    resize(Math.min(largest, Math.max(smallest, (pinch.size * apart(event)) / pinch.apart)));
  }, { passive: false });
  sheet.addEventListener('touchend', () => {
    if (!pinch) return;
    pinch = undefined;
    host.resized(sizeNow());
  });
}
