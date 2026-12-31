// The reading screen: a photo of a printed page, what was read from it line by line, and the means to correct it.
// Whatever the user does is an `Edit`; the screen is drawn from the desk that comes out of it.
import { perform } from '../src/engine.ts';
import { GROUPS, restBeats } from '../src/neumes.ts';
import { NOTE_NAMES } from '../src/notes.ts';
import type { Style } from '../src/notes.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { LINE_HEIGHT, UNIT as PRINTED } from '../src/reader/lines.ts';
import { SIGNS, cellOf, edit, nextSpot, review, spotsOf, toCheck } from '../src/reader/sheet.ts';
import type { Desk, Edit, Review, Sheet, SheetLine, Verdict } from '../src/reader/sheet.ts';
import { $, drawingOf, el, placeDrawing, svg } from './draw.ts';
import type { Drawn } from './draw.ts';
import { canDraw, drawNeume } from './ez.ts';
import { nameOf } from './names.ts';
import { giveWay } from './panel.ts';
import { onPhoto, readPhoto } from './photo.ts';
import { isCalm } from './glide.ts';
import { keepSheet, removeSheet } from './scores.ts';
import { noteText, words } from './words.ts';

/** Points of an ὀλίγον in the drawings here. */
const UNIT = 100;
/** Heights in a drawn line: the print, then what was read. */
const PRINT_HEIGHT = (LINE_HEIGHT / PRINTED) * UNIT, READ_HEIGHT = 180;
/** The size of the drawn neumes, and where they stand: the fonts keep room under them. */
const EM = (0.9 * UNIT) / drawNeume({ name: 'oligon', signs: [] }).width, BASELINE = PRINT_HEIGHT + 1.8 * EM;
const NEUMES = [...Object.keys(GROUPS), 'stavros', 'rest1', 'rest2', 'rest3'].filter(canDraw);

interface Host {
  /** Shows a finished sheet, and plays it if the user asked to hear it. */
  listen: (sheet: Sheet, atOnce: boolean) => void;
  /** Called when the screen closes and there is nothing to show. */
  closed: () => void;
}
let host: Host;
let desk: Desk;
/** Undefined if the sheet cannot be written as a score. */
let result: Review | undefined;
/** Ends the reading of a photo, while one is read. */
let stopReading: (() => void) | undefined;
/** Whether the user left the screen to hear the melody. */
let atOnce = false;
/** Each line on the screen, and the part of it that changes. */
let drawn: { root: HTMLElement; read: SVGElement; leave: HTMLElement }[] = [];

const texts = words.reading;
const say = (text: string) => { $('read-status').textContent = text; };
const drawable = (item: Pick<ReadItem, 'kind' | 'name' | 'signs'>): Drawn => cellOf(item, desk.sheet);
const known = (item: ReadItem) => item.kind === 'martyria' || canDraw(item.name);
const verdictOf = (line: number, index: number): Verdict => result?.verdicts[line][index] ?? { cut: false, doubt: false };

function drawLine(line: SheetLine, row: number) {
  const { root, read, leave } = drawn[row], { at } = desk;
  root.classList.toggle('off', !!line.off);
  root.firstElementChild!.ariaLabel = texts.line(row + 1, line.items.filter(({ kind }) => kind === 'neume').length);
  leave.textContent = line.off ? texts.putBack : texts.leaveOut;
  read.replaceChildren();
  line.items.forEach((item, index) => {
    const { doubt, fits } = verdictOf(row, index);
    const x = (item.from - line.left) * UNIT, width = Math.max(24, (item.to - item.from) * UNIT);
    const chosen = at?.line === row && at.index === index;
    if (doubt || chosen) svg(read, 'rect', { class: chosen ? 'chosen' : 'doubt', x: x - 5, y: 4, width: width + 10, height: PRINT_HEIGHT + READ_HEIGHT - 8, rx: 10 });
    if (fits === false) svg(read, 'rect', { class: 'misfit', x: x - 14, y: PRINT_HEIGHT + READ_HEIGHT - 9, width: width + 28, height: 7 });
    if (!known(item)) return;
    const drawing = drawingOf(drawable(item));
    placeDrawing(read, drawing, x + (width - drawing.width * EM) / 2, BASELINE, EM);
  });
}

/** Puts a line on the screen. Its print stays; `drawLine` draws what was read. */
function addLine({ print, left, wide }: SheetLine, row: number) {
  const root = el('div', 'read-line');
  const picture = svg(root, 'svg', { viewBox: `0 0 ${wide * UNIT} ${PRINT_HEIGHT + READ_HEIGHT}`, role: 'button', tabindex: 0 });
  svg(picture, 'image', { href: print, x: 0, y: 0, width: wide * UNIT, height: PRINT_HEIGHT, preserveAspectRatio: 'none' });
  const read = svg(picture, 'g', { class: 'signs' });
  picture.addEventListener('click', (event) => {
    const box = picture.getBoundingClientRect(), { items } = desk.sheet.lines[row];
    const x = ((event.clientX - box.left) / box.width) * wide + left;
    const off = ({ from, to }: ReadItem) => Math.abs(x - (from + to) / 2);
    const index = items.reduce((nearest, item, i) => (off(item) < off(items[nearest]) ? i : nearest), 0);
    if (items.length) look({ line: row, index });
  });
  picture.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!desk.sheet.lines[row].items.length) return;
    look({ line: row, index: 0 });
    $('fix-on').focus();
  });
  const leave = el('button', 'quiet');
  leave.type = 'button';
  leave.addEventListener('click', () => change({ do: 'turn line', line: row }));
  root.append(leave);
  $('lines').append(root);
  drawn.push({ root, read, leave });
}

/** Lines keep their sizes to each other, so a short one is not blown up. */
function fitWidths() {
  const { lines } = desk.sheet, widest = Math.max(...lines.map((line) => line.wide));
  drawn.forEach(({ root }, row) => root.firstElementChild!.setAttribute('width', `${(lines[row].wide / widest) * 100}%`));
}

function drawLines() {
  desk.sheet.lines.slice(drawn.length).forEach((line) => addLine(line, drawn.length));
  desk.sheet.lines.forEach(drawLine);
}

function summarize() {
  if (stopReading || !desk.sheet.lines.length) return;
  const { doubts, misfits } = toCheck(desk.sheet, result ?? { verdicts: [] });
  const some = doubts.length + misfits.length > 0;
  say(some ? texts.toCheck(doubts.length, misfits.length) : texts.allWell);
  $<HTMLButtonElement>('next-doubt').hidden = !some;
}

/** Works the melody out again, draws everything, and keeps the sheet. */
function refresh() {
  const { sheet } = desk;
  try { result = review(sheet); } catch { result = undefined; }
  drawLines();
  fitWidths();
  $<HTMLButtonElement>('listen').disabled = !!stopReading || !result?.score.items.some((item) => item.kind === 'note');
  summarize();
  drawPanel();
  keep();
}
function keep() {
  if (desk.sheet.lines.length) keepSheet(desk.sheet).catch(() => say(texts.noRoom));
}
function change(how: Edit) {
  desk = edit(desk, how);
  refresh();
}
/** Only what is looked at changes, not the melody. */
function look(at: Desk['at']) {
  desk = edit(desk, { do: 'look', at });
  drawLines();
  drawPanel();
  if (at) drawn[at.line].root.scrollIntoView({ block: 'start', behavior: isCalm() ? 'instant' : 'smooth' });
}

function choice(parent: Element, sign: Drawn, label: string, on: boolean, choose: () => void) {
  const button = el('button', 'choice');
  button.type = 'button';
  button.ariaLabel = label;
  button.title = label;
  button.ariaPressed = String(on);
  const drawing = drawingOf(sign);
  const picture = svg(button, 'svg', { class: 'signs', width: `${drawing.width}em`, height: '1.95em' });
  placeDrawing(picture, drawing, 0, 2, 1, 'em');
  button.addEventListener('click', choose);
  parent.append(button);
}

function drawPanel() {
  const { sheet, at } = desk;
  $('fix').hidden = !at;
  if (!at) return;
  const line = sheet.lines[at.line], item = line.items[at.index], { reached, fits, cut } = verdictOf(at.line, at.index);
  const notes = [nameOf(item)];
  if (item.kind === 'neume' && reached) notes.push(texts.reaches(noteText(reached)));
  if (item.kind === 'martyria' && fits === false && reached) notes.push(texts.misfit(noteText(reached)));
  if (cut) notes.push(texts.cut);
  if (item.loose) notes.push(texts.loose);
  $('fix-name').textContent = notes.join('. ').concat('.');

  const middle = (item.from + item.to) / 2 - line.left, half = 1.7;
  const closeUp = $<SVGElement>('fix-print');
  closeUp.setAttribute('viewBox', `${(middle - half) * UNIT} 10 ${half * 2 * UNIT} ${PRINT_HEIGHT - 20}`);
  closeUp.replaceChildren();
  svg(closeUp, 'rect', { class: 'chosen', x: (item.from - line.left) * UNIT - 5, y: 0, width: (item.to - item.from) * UNIT + 10, height: PRINT_HEIGHT, rx: 10 });
  svg(closeUp, 'image', { href: line.print, x: 0, y: 0, width: line.wide * UNIT, height: PRINT_HEIGHT, preserveAspectRatio: 'none' });

  for (const id of ['choices', 'sign-choices']) $(id).replaceChildren();
  $('sign-choices').hidden = item.kind === 'martyria' || item.name === 'stavros';
  for (const name of NEUMES) {
    const plain = { kind: 'neume' as const, name, signs: [] };
    choice($('choices'), drawable(plain), nameOf(plain), item.kind === 'neume' && item.name === name, () => change({ do: 'correct', as: { kind: 'neume', name } }));
  }
  for (const name of NOTE_NAMES) {
    const station = { kind: 'martyria' as const, name, signs: [] };
    choice($('choices'), drawable(station), nameOf(station), item.kind === 'martyria' && item.name === name, () => change({ do: 'correct', as: station }));
  }
  if ($('sign-choices').hidden) return;
  const base = known(item) && !restBeats(item.name) ? item.name : 'oligon';
  for (const sign of SIGNS) {
    const signs = [sign];
    choice($('sign-choices'), drawable({ kind: 'neume', name: base, signs }), nameOf({ kind: 'neume', name: '', signs }), item.signs.includes(sign), () => change({ do: 'turn sign', sign }));
  }
}

function read(file: Blob) {
  stopReading?.();
  const before = desk.sheet.lines.length;
  const over = () => {
    stopReading = undefined;
    $('reading').ariaBusy = 'false';
  };
  $('reading').ariaBusy = 'true';
  say(texts.opening);
  stopReading = readPhoto(file, {
    read(done, all, line) {
      if (done === all) over();
      if (line) change({ do: 'add line', line });
      else if (done === all) refresh();
      if (done < all) say(texts.atLine(done + 1, all));
      else if (desk.sheet.lines.length === before) say(texts.nothing);
    },
    failed(why) {
      over();
      refresh();
      say(why === 'broke' ? texts.broke : texts.notPicture);
    },
  });
}

/** Opens a sheet, new or read before. */
export function openSheet(sheet: Sheet) {
  desk = { sheet };
  drawn = [];
  $('lines').replaceChildren();
  $<HTMLInputElement>('read-title').value = sheet.title;
  $<HTMLSelectElement>('read-mode').value = String(sheet.mode);
  $<HTMLSelectElement>('read-style').value = sheet.style;
  $('player').hidden = true;
  $('reading').hidden = false;
  scrollTo(0, 0);
  giveWay();
  if (String(history.state).startsWith('panel')) history.replaceState('reading', '');
  else if (history.state !== 'reading') history.pushState('reading', '');
  refresh();
}

/** Starts a new sheet from a photo. The ἦχος is a first guess that the user can change. */
export function readNew(file: Blob, mode: number, others: number) {
  openSheet({ id: crypto.randomUUID(), title: texts.newTitle(others + 1), mode, style: 'sticheraric', lines: [] });
  read(file);
}

function close() {
  stopReading?.();
  stopReading = undefined;
  $('reading').ariaBusy = 'false';
  $('reading').hidden = true;
  $('player').hidden = false;
  if (desk.sheet.lines.length) host.listen(desk.sheet, atOnce);
  else host.closed();
  atOnce = false;
}

export function setUpReading(given: Host) {
  host = given;
  $('read-mode').append(...words.modeNames.map((name, i) => new Option(name, String(i + 1))));
  $('read-style').append(...Object.entries(words.styles).map(([style, name]) => new Option(name, style)));
  $('read-title').addEventListener('input', () => {
    desk = edit(desk, { do: 'describe', as: { title: $<HTMLInputElement>('read-title').value.trim() || desk.sheet.title } });
    keep();
  });
  $('read-mode').addEventListener('change', () => change({ do: 'describe', as: { mode: Number($<HTMLSelectElement>('read-mode').value) } }));
  $('read-style').addEventListener('change', () => change({ do: 'describe', as: { style: $<HTMLSelectElement>('read-style').value as Style } }));
  onPhoto($<HTMLInputElement>('more-photo'), read);
  $('back').addEventListener('click', () => history.back());
  addEventListener('popstate', () => { if (!$('reading').hidden) close(); });
  $('listen').addEventListener('click', () => {
    try { perform(result!.score); } catch {
      say(texts.unplayable);
      return;
    }
    atOnce = true;
    history.back();
  });
  $('remove').addEventListener('click', () => {
    const button = $('remove');
    if (button.dataset.asked !== 'yes') {
      button.dataset.asked = 'yes';
      button.textContent = $('remove-status').textContent = texts.removeSure;
      return;
    }
    void removeSheet(desk.sheet).catch(() => undefined);
    desk = { sheet: { ...desk.sheet, lines: [] } };
    history.back();
  });
  $('remove').addEventListener('blur', () => { // the user turned to something else
    $('remove').dataset.asked = '';
    $('remove').textContent = texts.remove;
    $('remove-status').textContent = '';
  });
  const step = (way: 1 | -1, among = spotsOf(desk.sheet)) => { if (among.length) look(nextSpot(among, desk.at, way)); };
  $('next-doubt').addEventListener('click', () => {
    const { doubts, misfits } = toCheck(desk.sheet, result ?? { verdicts: [] });
    step(1, [...doubts, ...misfits]);
  });
  $('fix-back').addEventListener('click', () => step(-1));
  $('fix-on').addEventListener('click', () => step(1));
  $('fix-close').addEventListener('click', () => look(undefined));
  $('fix-remove').addEventListener('click', () => change({ do: 'erase' }));
  $('fix-add').addEventListener('click', () => change({ do: 'insert' }));
}
