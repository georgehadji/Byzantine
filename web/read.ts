// The reading screen: a photo of a printed page, what was read from it line by line, and the means to correct it.
import { perform } from '../src/engine.ts';
import { GROUPS } from '../src/neumes.ts';
import { NOTE_NAMES } from '../src/notes.ts';
import type { Style } from '../src/notes.ts';
import type { PhthoraSign } from '../src/page.ts';
import type { Gray } from '../src/reader/image.ts';
import type { ReadLine } from '../src/reader/index.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { PHTHORA_SIGNS, PHTHORES } from '../src/reader/score.ts';
import { THEORIES } from '../src/theories/index.ts';
import { $, MODE_NAMES, STYLE_NAMES, drawingOf, greek, placeDrawing, svg } from './draw.ts';
import type { Drawn } from './draw.ts';
import { canDraw, drawNeume } from './ez.ts';
import { nameOf } from './names.ts';
import { giveWay } from './panel.ts';
import type { PageReply } from './reader-worker.ts';
import { dropSheet, keepSheet, readSheet } from './sheets.ts';
import type { Sheet, SheetLine } from './sheets.ts';

/** Below this the user is asked to look. */
const SURE = 0.6;
/** The reader looks at no more than this. */
const LONGEST = 2600;
/** Points of a line's picture for one ὀλίγον, and in the drawings here. */
const PRINT = 64, UNIT = 100;
/** Heights in a drawn line: the print, then what was read. */
const PRINT_HEIGHT = 200, READ_HEIGHT = 180;
/** The size of the drawn neumes, and where they stand: the fonts keep room under them. */
const EM = (0.9 * UNIT) / drawNeume({ name: 'oligon', signs: [] }).width, BASELINE = PRINT_HEIGHT + 1.8 * EM;

const NEUMES = [...Object.keys(GROUPS), 'stavros', 'rest1', 'rest2', 'rest3'].filter(canDraw);
const SIGNS = [
  'klasma', 'apli', 'dipli', 'tripli', 'gorgon', 'gorgon-dot-left', 'gorgon-dot-right', 'digorgon', 'trigorgon', 'argon',
  'vareia', 'psifiston', 'antikenoma', 'omalon', 'eteron', 'diesis2', 'diesis4', 'yfesi2', 'yfesi4', 'yfesi-geniki', ...PHTHORA_SIGNS,
];
/** Of these a neume can have only one. */
const ONE_OF = [['klasma', 'apli', 'dipli', 'tripli'], SIGNS.filter((s) => /gorgon|argon/.test(s)), SIGNS.filter((s) => /^(diesis|yfesi)/.test(s)), PHTHORA_SIGNS];

interface Host {
  /** Shows and plays a finished sheet. */
  listen: (sheet: Sheet, atOnce: boolean) => void;
  removed: (sheet: Sheet) => void;
  /** Called when the screen closes without either. */
  closed: () => void;
}
let host: Host;
let sheet: Sheet;
let result: ReturnType<typeof readSheet> | undefined;
/** The neume being looked at. */
let at: { line: SheetLine; index: number } | undefined;
let worker: Worker | undefined;
/** Whether the user left the screen to hear the melody. */
let atOnce = false;
/** The part of each line's drawing that changes. */
const drawn = new Map<SheetLine, { root: HTMLElement; read: SVGElement }>();

const say = (text: string) => { $('read-status').textContent = text; };

function drawable(item: ReadItem): Drawn {
  if (item.kind === 'martyria') {
    const { scales, modes } = THEORIES.committee;
    return { kind: 'martyria', note: item.name, family: scales[modes[sheet.mode][sheet.style].scale].signs };
  }
  const sign = item.signs.find((s) => PHTHORA_SIGNS.includes(s));
  let phthora: PhthoraSign | undefined;
  if (sign) phthora = Object.hasOwn(PHTHORES, sign) ? { family: PHTHORES[sign].scale as 'soft', note: sign === 'ph-ni2' ? "ni'" : PHTHORES[sign].notes[0] } : { chroa: sign };
  return { kind: 'neume', name: item.name, signs: item.signs.filter((s) => s !== sign), phthora };
}

const known = (item: ReadItem) => item.kind === 'martyria' || canDraw(item.name);

/** What the user should know about an item. */
function verdict(line: SheetLine, index: number) {
  const row = result?.sung.indexOf(line) ?? -1, item = line.items[index];
  const [fits, reached, cut] = row < 0 || !result ? [] : [result.fits[row][index], result.reached[row][index], result.cut[row][index]];
  return { item, fits, reached, cut: !!cut, doubt: row >= 0 && (item.sure < SURE || !!cut || !!item.loose) };
}

function drawLine(line: SheetLine) {
  const { root, read } = drawn.get(line)!;
  root.classList.toggle('off', !!line.off);
  read.replaceChildren();
  line.items.forEach((item, index) => {
    const { doubt, fits } = verdict(line, index);
    const x = (item.from - line.left) * UNIT, width = Math.max(24, (item.to - item.from) * UNIT);
    const chosen = at?.line === line && at.index === index;
    if (doubt || chosen) svg(read, 'rect', { class: chosen ? 'chosen' : 'doubt', x: x - 5, y: 4, width: width + 10, height: PRINT_HEIGHT + READ_HEIGHT - 8, rx: 10 });
    if (fits === false) svg(read, 'rect', { class: 'misfit', x: x - 14, y: PRINT_HEIGHT + READ_HEIGHT - 9, width: width + 28, height: 7 });
    if (!known(item)) return;
    const drawing = drawingOf(drawable(item));
    placeDrawing(read, drawing, x + (width - drawing.width * EM) / 2, BASELINE, EM);
  });
}

function addLine(line: SheetLine) {
  const root = document.createElement('div');
  root.className = 'read-line';
  const picture = svg(root, 'svg', { viewBox: `0 0 ${line.wide * UNIT} ${PRINT_HEIGHT + READ_HEIGHT}`, role: 'img', 'aria-label': 'Τυπωμένη γραμμή και από κάτω όσα διαβάστηκαν' });
  svg(picture, 'image', { href: line.print, x: 0, y: 0, width: line.wide * UNIT, height: PRINT_HEIGHT, preserveAspectRatio: 'none' });
  const read = svg(picture, 'g', { class: 'signs' });
  picture.addEventListener('click', (event) => {
    const box = picture.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * line.wide + line.left;
    const off = ({ from, to }: ReadItem) => Math.abs(x - (from + to) / 2);
    let index = 0;
    line.items.forEach((item, i) => { if (off(item) < off(line.items[index])) index = i; });
    if (line.items.length) select({ line, index });
  });
  const leave = document.createElement('button');
  leave.type = 'button';
  leave.className = 'quiet';
  const name = () => { leave.textContent = line.off ? 'Βάλε ξανά τη γραμμή' : 'Βγάλε τη γραμμή'; };
  name();
  leave.addEventListener('click', () => {
    if (line.off) delete line.off;
    else line.off = true;
    name();
    changed();
  });
  root.append(leave);
  $('lines').append(root);
  drawn.set(line, { root, read });
  fitWidths();
}

/** Lines keep their sizes to each other, so a short one is not blown up. */
function fitWidths() {
  const widest = Math.max(...sheet.lines.map((line) => line.wide));
  for (const [line, { root }] of drawn) root.firstElementChild!.setAttribute('width', `${(line.wide / widest) * 100}%`);
}

const everyItem = () => sheet.lines.flatMap((line) => line.items.map((_, index) => ({ line, index })));
const toCheck = () => everyItem().filter(({ line, index }) => {
  const { doubt, fits, item } = verdict(line, index);
  return doubt || (fits === false && item.kind === 'martyria');
});

function summarize() {
  if (worker) return; // still reading
  if (!sheet.lines.length) return;
  const items = everyItem().map(({ line, index }) => verdict(line, index));
  const doubts = items.filter(({ doubt }) => doubt).length;
  const misfits = items.filter(({ fits, item }) => fits === false && item.kind === 'martyria').length;
  const parts = [doubts && `${doubts} ${doubts === 1 ? 'αβέβαιο νεύμα' : 'αβέβαια νεύματα'}`, misfits && `${misfits} ${misfits === 1 ? 'μαρτυρία που δεν βγαίνει' : 'μαρτυρίες που δεν βγαίνουν'}`].filter(Boolean);
  say(parts.length ? `Για έλεγχο: ${parts.join(', ')}. Πατήστε ένα νεύμα για να το διορθώσετε.`
    : 'Όλα τα νεύματα διαβάστηκαν και η μελωδία συμφωνεί με τις μαρτυρίες. Πατήστε ένα νεύμα αν θέλετε να το αλλάξετε.');
  $<HTMLButtonElement>('next-doubt').hidden = !parts.length;
}

/** After every change: works the melody out again, draws, and keeps the sheet. */
function changed() {
  try { result = readSheet(sheet); } catch { result = undefined; }
  for (const line of sheet.lines) drawLine(line);
  $<HTMLButtonElement>('listen').disabled = !!worker || !result?.score.items.some((item) => item.kind === 'note');
  summarize();
  drawPanel();
  keep();
}

function keep() {
  if (sheet.lines.length) keepSheet(sheet).catch(() => say('Η παρτιτούρα δεν χώρεσε στη μνήμη του κινητού και θα χαθεί όταν κλείσει η εφαρμογή.'));
}

function select(place: typeof at) {
  at = place;
  for (const line of sheet.lines) drawLine(line);
  drawPanel();
  if (at) drawn.get(at.line)!.root.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

/** Changes the chosen item. What the user says is sure. */
function correct(change: Partial<ReadItem>) {
  if (!at) return;
  const { loose: _, ...item } = at.line.items[at.index];
  at.line.items[at.index] = { ...item, ...change, sure: 1 };
  changed();
}

function choice(parent: Element, sign: Drawn, label: string, on: boolean, choose: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'choice';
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
  $('fix').hidden = !at;
  if (!at) return;
  const { line, index } = at, { item, reached, fits, cut } = verdict(line, index);
  const notes = [nameOf(item)];
  if (item.kind === 'neume' && reached) notes.push(`Η μελωδία φτάνει στον ${greek(reached)}`);
  if (item.kind === 'martyria' && fits === false && reached) notes.push(`Τα νεύματα όμως οδηγούν στον ${greek(reached)}: κάτι πριν από αυτήν διαβάστηκε λάθος`);
  if (cut) notes.push('Δεν ταιριάζει με τα διπλανά του και ακούγεται απλούστερο');
  if (item.loose) notes.push('Κοντά του υπάρχει και σημάδι που δεν μπήκε κάπου');
  $('fix-name').textContent = notes.join('. ').concat('.');

  const middle = (item.from + item.to) / 2 - line.left, half = 1.7;
  const closeUp = $<SVGElement>('fix-print');
  closeUp.setAttribute('viewBox', `${(middle - half) * UNIT} 10 ${half * 2 * UNIT} ${PRINT_HEIGHT - 20}`);
  closeUp.replaceChildren();
  svg(closeUp, 'rect', { class: 'chosen', x: (item.from - line.left) * UNIT - 5, y: 0, width: (item.to - item.from) * UNIT + 10, height: PRINT_HEIGHT, rx: 10 });
  svg(closeUp, 'image', { href: line.print, x: 0, y: 0, width: line.wide * UNIT, height: PRINT_HEIGHT, preserveAspectRatio: 'none' });

  for (const id of ['choices', 'sign-choices']) $(id).replaceChildren();
  $('sign-choices').hidden = item.kind === 'martyria' || item.name === 'stavros';
  const plain = (name: string): ReadItem => ({ ...item, kind: 'neume', name, signs: [] });
  for (const name of NEUMES) {
    const on = item.kind === 'neume' && item.name === name;
    choice($('choices'), drawable(plain(name)), nameOf(plain(name)), on, () => correct({ kind: 'neume', name }));
  }
  for (const name of NOTE_NAMES) {
    const station: ReadItem = { ...item, kind: 'martyria', name, signs: [] };
    choice($('choices'), drawable(station), nameOf(station), item.kind === 'martyria' && item.name === name, () => correct({ kind: 'martyria', name, signs: [] }));
  }
  if ($('sign-choices').hidden) return;
  const base = known(item) ? item.name : 'oligon';
  for (const sign of SIGNS) {
    const on = item.signs.includes(sign), rivals = ONE_OF.find((group) => group.includes(sign)) ?? [];
    const example = { ...plain(/^rest/.test(base) ? 'oligon' : base), signs: [sign] };
    choice($('sign-choices'), drawable(example), nameOf({ ...example, name: '' }), on, () =>
      correct({ signs: on ? item.signs.filter((s) => s !== sign) : [...item.signs.filter((s) => !rivals.includes(s)), sign] }));
  }
}

function step(way: 1 | -1, among = everyItem()) {
  if (!among.length) return;
  const all = everyItem(), here = at ? all.findIndex(({ line, index }) => line === at!.line && index === at!.index) : -1;
  const place = (p: { line: SheetLine; index: number }) => all.findIndex(({ line, index }) => line === p.line && index === p.index);
  const next = way > 0 ? among.find((p) => place(p) > here) : among.findLast((p) => place(p) < here);
  select(next ?? among[way > 0 ? 0 : among.length - 1]);
}

/** The photo as grey points, upright and no larger than needed. */
async function grey(file: Blob): Promise<Gray> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST / Math.max(picture.width, picture.height));
  const width = Math.round(picture.width * scale), height = Math.round(picture.height * scale);
  const canvas = new OffscreenCanvas(width, height), pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, width, height);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, 0, 0, width, height);
  picture.close();
  const { data } = pen.getImageData(0, 0, width, height), points = new Uint8Array(width * height);
  for (let i = 0; i < points.length; i++) points[i] = (data[4 * i] * 77 + data[4 * i + 1] * 150 + data[4 * i + 2] * 29) >> 8;
  return { width, height, data: points };
}

/** Keeps the part of the line that has neumes, as a small picture. */
function keepLine({ image, items }: ReadLine): SheetLine {
  const left = Math.max(0, Math.min(...items.map((item) => item.from)) - 0.35);
  const right = Math.min(image.width / PRINT, Math.max(...items.map((item) => item.to)) + 0.35);
  const x0 = Math.floor(left * PRINT), width = Math.ceil(right * PRINT) - x0;
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height: image.height });
  const pen = canvas.getContext('2d')!, points = pen.createImageData(width, image.height);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < width; x++) points.data.set([0, 0, 0, 255 - (image.data[y * image.width + x0 + x] ?? 255)], (y * width + x) * 4);
  }
  pen.putImageData(points, 0, 0); // ink on nothing, so it can be shown in light and dark
  return { print: canvas.toDataURL('image/webp', 0.7), left: x0 / PRINT, wide: width / PRINT, items };
}

async function readPhoto(file: Blob) {
  worker?.terminate();
  say('Ανοίγω τη φωτογραφία…');
  let points: Gray;
  try { points = await grey(file); } catch {
    say('Αυτό το αρχείο δεν ανοίγει ως εικόνα. Δοκιμάστε μια φωτογραφία JPEG ή PNG.');
    return;
  }
  const before = sheet.lines.length, mine = new Worker(new URL('./reader-worker.ts', import.meta.url), { type: 'module' });
  const end = () => {
    mine.terminate();
    if (worker === mine) worker = undefined;
    $('reading').ariaBusy = 'false';
  };
  worker = mine;
  $('reading').ariaBusy = 'true';
  say('Ψάχνω τις γραμμές…');
  mine.onmessage = ({ data: { line, done, all } }: MessageEvent<PageReply>) => {
    if (line) {
      const kept = keepLine(line);
      sheet.lines.push(kept);
      addLine(kept);
    }
    if (done === all) {
      end();
      if (sheet.lines.length === before) {
        say('Δεν βρέθηκαν νεύματα. Η παρτιτούρα πρέπει να είναι τυπωμένη, ολόκληρη μέσα στη φωτογραφία, ίσια και με καλό φως.');
        return;
      }
    } else say(`Διαβάζω τη γραμμή ${done + 1} από ${all}…`);
    if (line || done === all) changed();
  };
  mine.onerror = () => { end(); say('Η ανάγνωση σταμάτησε από ένα σφάλμα. Δοκιμάστε ξανά.'); changed(); };
  mine.postMessage(points, [points.data.buffer as ArrayBuffer]);
}

function show(opened: Sheet) {
  sheet = opened;
  at = undefined;
  drawn.clear();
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
  sheet.lines.forEach(addLine);
  changed();
}

function hide() {
  worker?.terminate();
  worker = undefined;
  at = undefined;
  $('reading').hidden = true;
  $('player').hidden = false;
}

/** Opens a sheet that was read before. */
export const correctSheet = (opened: Sheet) => show(opened);

/** Starts a new sheet from a photo. The ἦχος is a first guess that the user can change. */
export function readNew(file: File, mode: number, others: number) {
  show({ id: crypto.randomUUID(), title: `Παρτιτούρα ${others + 1}`, mode, style: 'sticheraric', lines: [] });
  void readPhoto(file);
}

/** The first file chosen; the same one can be chosen again afterwards. */
export function onPhoto(input: HTMLInputElement, use: (file: File) => void) {
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) use(file);
  });
}

export function setUp(given: Host) {
  host = given;
  $('read-mode').append(...MODE_NAMES.map((name, i) => new Option(i === 6 ? 'Ήχος Βαρύς' : `Ήχος ${name}`, String(i + 1))));
  $('read-style').append(...Object.entries(STYLE_NAMES).map(([style, name]) => new Option(name, style)));
  $('read-title').addEventListener('input', () => { sheet.title = $<HTMLInputElement>('read-title').value.trim() || sheet.title; keep(); });
  $('read-mode').addEventListener('change', () => { sheet.mode = Number($<HTMLSelectElement>('read-mode').value); changed(); });
  $('read-style').addEventListener('change', () => { sheet.style = $<HTMLSelectElement>('read-style').value as Style; changed(); });
  onPhoto($<HTMLInputElement>('more-photo'), (file) => void readPhoto(file));
  $('back').addEventListener('click', () => history.back());
  addEventListener('popstate', () => {
    if ($('reading').hidden) return;
    hide();
    if (sheet.lines.length) host.listen(sheet, atOnce);
    else host.closed();
    atOnce = false;
  });
  $('listen').addEventListener('click', () => {
    try { perform(result!.score); } catch {
      say('Η μελωδία δεν μπορεί να παιχτεί όπως διαβάστηκε. Διορθώστε πρώτα τα σημειωμένα νεύματα.');
      return;
    }
    atOnce = true;
    history.back();
  });
  $('remove').addEventListener('click', () => {
    const button = $('remove');
    if (button.dataset.asked !== 'yes') {
      button.dataset.asked = 'yes';
      button.textContent = 'Πατήστε ξανά για διαγραφή';
      setTimeout(() => { button.dataset.asked = ''; button.textContent = 'Διαγραφή'; }, 4000);
      return;
    }
    void dropSheet(sheet.id).catch(() => undefined);
    sheet.lines = [];
    host.removed(sheet);
    history.back();
  });
  $('next-doubt').addEventListener('click', () => step(1, toCheck()));
  $('fix-back').addEventListener('click', () => step(-1));
  $('fix-on').addEventListener('click', () => step(1));
  $('fix-close').addEventListener('click', () => select(undefined));
  $('fix-remove').addEventListener('click', () => {
    if (!at) return;
    at.line.items.splice(at.index, 1);
    at = at.line.items.length ? { line: at.line, index: Math.min(at.index, at.line.items.length - 1) } : undefined;
    changed();
  });
  $('fix-add').addEventListener('click', () => {
    if (!at) return;
    const { line, index } = at, from = line.items[index].to, to = line.items[index + 1]?.from ?? from + 0.6;
    const middle = Math.min((from + to) / 2, line.left + line.wide - 0.25), half = Math.max(0.2, Math.min(0.5, (to - from) / 2));
    line.items.splice(index + 1, 0, { kind: 'neume', name: 'ison', signs: [], from: middle - half, to: middle + half, sure: 1 });
    at = { line, index: index + 1 };
    changed();
  });
}
