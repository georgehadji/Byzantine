// The player screen: choose an ήχος or a scale, see its neumes or its true pitches, and hear it.
import { perform } from '../src/engine.ts';
import type { Performance } from '../src/engine.ts';
import { exercises } from '../src/exercises.ts';
import type { Drill } from '../src/exercises.ts';
import { parseScore } from '../src/neumes.ts';
import type { Score } from '../src/neumes.ts';
import { page, words } from '../src/page.ts';
import { DEFAULT_NI_HZ, INSTRUMENTS, SAMPLE_RATE } from '../src/synth.ts';
import type { InstrumentName } from '../src/synth.ts';
import { phrases, placeAt, turns } from '../src/turns.ts';
import type { Turn } from '../src/turns.ts';
import type { ScoreEntry } from './build.ts';
import { MODE_NAMES, STYLE_NAMES, drawingOf, greek, placeDrawing, svg } from './draw.ts';
import { correctSheet, onPhoto, readNew, setUp } from './read.ts';
import { allSheets, readSheet } from './sheets.ts';
import type { Sheet } from './sheets.ts';
import type { Reply, Request } from './worker.ts';

/** Where the exercises stand among the ήχοι, which are 1 to 8. */
const PRACTICE = 9;

/** The keys of a piano, from the one nearest to the usual Νη. */
const KEYS = ['Ντο', 'Ντο♯', 'Ρε', 'Μι♭', 'Μι', 'Φα', 'Φα♯', 'Σολ', 'Λα♭', 'Λα', 'Σι♭', 'Σι'];

const VIEWS = { neumes: 'Νεύματα', chart: 'Γράφημα' };

/** What a line of neumes shows of the font, in ems over its baseline. A few high leaps reach into the white above. */
const PAGE_TOP = 1.82, PAGE_BOTTOM = 0.34;
const BEAT_WIDTH = 34;
/** Choir, ίσον and echo together reach about 2.4 before this. */
const LEVEL = 0.4;
/** Each is about two seconds long. */
const CHUNKS_AHEAD = 3;
const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const playButton = $<HTMLButtonElement>('play');

let score: Score;
let played: Performance;
let bars: SVGElement[] = [];
/** For each note, the neumes that carry it. */
let cells: HTMLElement[] = [];
let shown = -1;
/** The note chosen to start from; -1 for the beginning. */
let chosenNote = -1;
let context: AudioContext | undefined;
let current: Playback | undefined;
let lastId = 0;
const chosen = { file: '', mode: 0, view: 'neumes' as keyof typeof VIEWS, instrument: 'choir' as InstrumentName, ison: true, attractions: true, qualities: true,
  /** In semitones from the usual one. */
  speed: 1, pitch: 0, repeat: false, answer: false, soundOpen: false };

const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

function drawPage() {
  cells = [];
  $('page').ariaLabel = words(score) || 'Νεύματα';
  $('page').replaceChildren();
  for (const sign of page(score, played)) {
    const cell = document.createElement('span'), syllable = document.createElement('span');
    cell.className = 'cell';
    syllable.className = 'syllable';
    const drawing = drawingOf(sign);
    const signs = svg(cell, 'svg', { class: 'signs', width: `${drawing.width}em`, height: `${PAGE_TOP - PAGE_BOTTOM}em` });
    placeDrawing(signs, drawing, 0, PAGE_TOP, 1, 'em');
    cell.append(syllable);
    if (sign.kind === 'martyria') { // never alone at the start of a line
      const before = $('page').lastElementChild;
      const pair = document.createElement('span');
      pair.className = 'pair';
      before?.replaceWith(pair);
      pair.append(...before ? [before] : [], cell);
      if (!before) $('page').append(pair);
      continue;
    }
    // Practice is παραλλαγή: the notes are sung by name.
    syllable.textContent = sign.syllable ?? (chosen.mode === PRACTICE ? greek(played.melody[sign.first].name) : '');
    if (sign.syllable === '') syllable.classList.add('held');
    for (let i = 0; i < sign.count; i++) cells[sign.first + i] = cell;
    if (sign.count) cell.addEventListener('click', () => choose(sign.first));
    $('page').append(cell);
  }
}

function draw() {
  $('page').hidden = chosen.view !== 'neumes';
  $('chart').hidden = chosen.view !== 'chart';
  bars = [];
  cells = [];
  if (chosen.view === 'neumes') drawPage();
  else drawChart();
  shown = -1;
  markPhrase();
}

function drawChart() {
  const degrees = $<SVGElement>('degrees'), melody = $<SVGElement>('melody');
  degrees.replaceChildren();
  melody.replaceChildren();
  for (const e of [degrees, melody]) e.setAttribute('height', '0'); // the old drawing would hold the chart open
  const height = $('chart').clientHeight - 2;
  const all = [...played.melody, ...played.ison].map((n) => n.moria);
  const low = Math.min(...all), high = Math.max(...all);
  const y = (moria: number) => height - 24 - ((moria - low) / (high - low)) * (height - 48);
  const width = played.beats * BEAT_WIDTH + 24;
  melody.setAttribute('width', String(width));
  for (const e of [degrees, melody]) e.setAttribute('height', String(height));

  const natural = new Map(played.melody.map((n) => [n.moria - n.attraction - n.accidental, n.name]));
  for (const [moria, name] of natural) {
    svg(degrees, 'text', { x: 8, y: y(moria) }, greek(name));
    svg(melody, 'line', { class: 'degree', x1: 0, x2: width, y1: y(moria), y2: y(moria) });
  }
  if (chosen.ison) {
    for (const n of played.ison) {
      svg(melody, 'line', {
        class: 'ison', x1: 8 + n.startBeat * BEAT_WIDTH, x2: 8 + (n.startBeat + n.beats) * BEAT_WIDTH,
        y1: y(n.moria) + 9, y2: y(n.moria) + 9,
      });
    }
  }
  bars = played.melody.map((n, i) => {
    const bar = svg(melody, 'rect', {
      class: n.attraction || n.accidental ? 'bar moved' : 'bar', rx: 4, height: 8,
      x: 8 + n.startBeat * BEAT_WIDTH, y: y(n.moria) - 4, width: n.beats * BEAT_WIDTH - 3,
    });
    bar.addEventListener('click', () => choose(i));
    return bar;
  });
  svg(melody, 'line', { id: 'playhead', x1: -5, x2: -5, y1: 0, y2: height });
}

/** The notes from low to high with the μόρια between them. */
function intervals({ melody }: Performance) {
  const notes = [...new Map(melody.map((n) => [n.moria, n.name]))].sort(([a], [b]) => a - b);
  return notes.map(([moria, name], i) => (i ? `${moria - notes[i - 1][0]} ` : '') + greek(name)).join(' ');
}

const legend = () => (chosen.view === 'neumes' ? 'Πατήστε ένα νεύμα για να αρχίσει από εκεί.' : chosen.mode === PRACTICE ? 'Οι αριθμοί είναι τα μόρια ανάμεσα στους φθόγγους.' : chosen.attractions
  ? 'Με κόκκινο: φθόγγοι που αλλάζουν με έλξη.' : 'Χωρίς έλξεις: τα φυσικά διαστήματα.');

function show(i: number, yours = false) {
  const mine = 'Εσείς: ';
  if (i === shown && $('note').textContent!.startsWith(mine) === yours) return;
  for (const marks of [bars, cells]) {
    marks[shown]?.classList.remove('now');
    marks[i]?.classList.add('now');
  }
  shown = i;
  const n = played.melody[i];
  if (!n) { $('note').textContent = legend(); return; }
  const change = n.attraction ? `, έλξη ${n.attraction > 0 ? '+' : '−'}${Math.abs(n.attraction)} μόρια (${n.attractionSource!.replace(' (mostly)', '').replace(' with ', ', ')})` : '';
  $('note').textContent = (yours ? mine : '') + greek(n.name) + change;
}

const beatOf = (note: number) => played.melody[note]?.startBeat ?? 0;

/** Shades the phrase that will be repeated. */
function markPhrase(from = beatOf(chosenNote)) {
  const phrase = chosen.repeat ? phrases(score, played).find(([, to]) => to > from) : undefined;
  played.melody.forEach(({ startBeat }, i) =>
    cells[i]?.classList.toggle('part', !!phrase && startBeat >= phrase[0] && startBeat < phrase[1]));
}

/** A tap on a note: the melody starts there, or goes on from there if it is playing. */
function choose(note: number) {
  const playing = current !== undefined;
  if (playing) stop();
  chosenNote = !playing && note === chosenNote ? -1 : note;
  show(chosenNote);
  markPhrase();
  if (playing) play();
}

/** Keeps the line that is sung in the upper part of the page. */
function follow() {
  const cell = cells[shown];
  if (!cell) return;
  const sheet = $('page');
  const top = Math.max(0, cell.offsetTop - sheet.offsetTop - sheet.clientHeight / 4);
  if (line === cell.offsetTop) return;
  line = cell.offsetTop;
  sheet.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
/** Where the followed line stands on the page. */
let line = -1;

/** One playing of a score. Stopping ends it for good; the next tap makes a new one. */
interface Playback { id: number; turns: Turn[]; audio: AudioContext; out: GainNode; startsAt: number; until: number; over: boolean }

function movePlayhead(playback: Playback) {
  if (playback !== current) return;
  const { audio, startsAt } = playback;
  const beat = ((audio.currentTime - startsAt - (audio.outputLatency || 0)) * played.tempo) / 60;
  const place = placeAt(playback.turns, beat);
  if (place) { // afterwards the echo is still sounding
    const x = 8 + place.beat * BEAT_WIDTH;
    $('playhead')?.setAttribute('x1', String(x));
    $('playhead')?.setAttribute('x2', String(x));
    const scroller = $('scroller');
    scroller.scrollLeft = x - scroller.clientWidth / 3;
    $('page').classList.toggle('yours', place.yours);
    show(played.melody.findLastIndex((n) => n.startBeat <= place.beat), place.yours);
    follow();
  }
  requestAnimationFrame(() => movePlayhead(playback));
}

function stop() {
  current?.out.disconnect();
  current = undefined;
  playButton.textContent = 'Αναπαραγωγή';
  $('note').ariaLive = 'polite';
  $('playhead')?.setAttribute('x1', '-5');
  $('playhead')?.setAttribute('x2', '-5');
  $('page').classList.remove('yours');
  if (played) show(chosenNote);
}

const ask = (request: Request) => worker.postMessage(request);

function play(from = beatOf(chosenNote)) {
  context ??= new AudioContext({ sampleRate: SAMPLE_RATE }); // the same rate, so stretches join without a click
  void context.resume(); // must happen inside the tap
  const out = new GainNode(context, { gain: LEVEL });
  out.connect(context.destination);
  current = { id: ++lastId, audio: context, out, turns: turns(score, played, from, chosen), startsAt: 0, until: 0, over: false };
  playButton.textContent = 'Διακοπή';
  $('note').ariaLive = 'off'; // a screen reader must not speak every note over the music
  line = -1;
  const { attractions, qualities, speed, ison, instrument } = chosen;
  const niHz = DEFAULT_NI_HZ * 2 ** (chosen.pitch / 12);
  ask({ id: current.id, job: { score, attractions, qualities, speed, ison, instrument, niHz, turns: current.turns } });
  markPhrase(from);
  for (let i = 1; i < CHUNKS_AHEAD; i++) ask({ id: current.id });
}

worker.onmessage = ({ data: { id, samples } }: MessageEvent<Reply>) => {
  const playback = current;
  if (!playback || id !== playback.id) return; // stopped meanwhile
  if (!samples) { playback.over = true; return; }
  const { audio, out } = playback;
  const buffer = audio.createBuffer(1, samples.length, SAMPLE_RATE);
  buffer.copyToChannel(samples, 0);
  const source = new AudioBufferSourceNode(audio, { buffer });
  source.connect(out);
  const first = playback.until === 0;
  const soonest = Math.ceil((audio.currentTime + (first ? 0.05 : 0)) * SAMPLE_RATE) / SAMPLE_RATE;
  const at = Math.max(playback.until, soonest);
  // If the phone was too slow there is a gap, and the playhead waits with the sound.
  playback.startsAt += at - playback.until;
  playback.until = at + buffer.duration;
  const last = playback.until;
  source.onended = () => {
    if (playback !== current) return;
    if (!playback.over) ask({ id });
    else if (last === playback.until) stop();
  };
  source.start(at);
  if (first) movePlayhead(playback);
};
worker.onerror = () => {
  stop();
  $('note').textContent = 'Ο ήχος δεν μπόρεσε να δημιουργηθεί.';
};

/** Takes up a changed choice. A melody that is playing goes on from the note it had reached. */
function refresh() {
  const reached = current && beatOf(shown);
  stop();
  played = perform(score, chosen);
  const place = $('page').scrollTop;
  draw();
  $('page').scrollTop = place;
  $('note').textContent = legend();
  if (reached !== undefined) play(reached);
  else show(chosenNote);
}

/** The choices outlive the page: Android may close or rebuild it at any time. */
const save = () => localStorage.setItem('chosen', JSON.stringify(chosen));

const load = async (path: string) => {
  const answer = await fetch(new URL(`../scores/${path}`, import.meta.url));
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer;
};
/** Exercises come from the engine, melodies from files. */
interface Entry extends ScoreEntry { score?: Score; of?: string; drill?: Drill; sheet?: Sheet }
const entries: Entry[] = [
  ...await (await load('index.json')).json() as ScoreEntry[],
  ...exercises().map(({ id, ...exercise }) => ({ ...exercise, file: id, mode: PRACTICE })),
  ...(await allSheets()).filter((sheet) => sheet.lines.length).map(entryOf),
];
/** A score that was read from a photo stands with the others of its ἦχος. */
function entryOf(sheet: Sheet): Entry {
  return { file: `sheet:${sheet.id}`, title: sheet.title, mode: sheet.mode, sheet };
}

/** The ways to walk the opened scale, those the hymns need most first. */
function listDrills(entry: Entry) {
  const list = $<HTMLSelectElement>('drills');
  const ways = entries.filter((other) => other.drill && other.of === entry.of);
  list.replaceChildren(...[true, false].map((common) => {
    const group = document.createElement('optgroup');
    group.label = common ? 'Τα συχνότερα' : 'Σπανιότερα';
    group.append(...ways.filter(({ drill }) => drill!.common === common)
      .map(({ drill, file }) => new Option(drill!.label, file, false, file === entry.file)));
    return group;
  }));
  list.hidden = !ways.length;
}

/** Opens a score and lists the others of its ήχος. */
async function open(entry: Entry) {
  stop();
  chosen.file = entry.file;
  chosen.mode = entry.mode;
  save();
  const opened = entry.sheet ? readSheet(entry.sheet).score : entry.score ?? parseScore(await (await load(entry.file)).text());
  if (chosen.file !== entry.file) return; // another score was chosen meanwhile
  score = opened;
  chosenNote = -1;
  $('correct').hidden = !entry.sheet;
  $('modes').querySelectorAll('input')[entry.mode - 1].checked = true;
  const practice = entry.mode === PRACTICE;
  $('title').textContent = practice ? 'Κλίμακες και χρόες' : entry.mode === 7 ? 'Ήχος Βαρύς' : `Ήχος ${MODE_NAMES[entry.mode - 1]}`;
  $<HTMLInputElement>('attractions').disabled = practice; // a scale is heard as it is
  $('scroller').scrollLeft = 0;
  $('page').scrollTop = 0;
  const siblings = entries.filter((other) => other.mode === entry.mode && (other.of ?? other.file) === other.file);
  const list = $<HTMLSelectElement>('scores');
  list.replaceChildren(...siblings.map((other) => new Option(other.title, other.file, false, other.file === (entry.of ?? entry.file))));
  list.hidden = siblings.length < 2;
  listDrills(entry);
  refresh();
  const plain = entries.find((other) => other.file === entry.of)?.score;
  $('style').textContent = plain ? intervals(perform(plain)) : `${entry.title}, ${STYLE_NAMES[score.style]}`;
}

function radio(group: string, name: string, text: string, checked: boolean, choose: () => void) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = name;
  input.checked = checked;
  input.addEventListener('change', choose);
  const span = document.createElement('span');
  span.textContent = text;
  label.append(input, span);
  $(group).append(label);
  return input;
}

Object.assign(chosen, JSON.parse(localStorage.getItem('chosen') ?? '{}'));
if (!Object.hasOwn(INSTRUMENTS, chosen.instrument)) chosen.instrument = 'choir';
if (!Object.hasOwn(VIEWS, chosen.view)) chosen.view = 'neumes';
const key = (pitch: number) => `Νη = ${KEYS[(pitch + KEYS.length) % KEYS.length]}`;
const percent = (value: number) => `${value}%`;
/** What is chosen, readable while the panel is closed. */
const summarize = () => {
  $('summary').textContent = [INSTRUMENTS[chosen.instrument as 'choir'].label, percent(Math.round(chosen.speed * 100)), key(chosen.pitch)].join(' · ');
};
function slider(name: 'speed' | 'pitch', unit: number, text: (value: number) => string) {
  const input = $<HTMLInputElement>(name);
  input.value = String(chosen[name] / unit);
  chosen[name] = Number(input.value) * unit; // the slider keeps it within its limits
  const tell = () => { $(`${name}-text`).textContent = input.ariaValueText = text(Number(input.value)); };
  tell();
  input.addEventListener('input', tell);
  input.addEventListener('change', () => {
    chosen[name] = Number(input.value) * unit;
    save();
    summarize();
    refresh();
  });
}
slider('speed', 0.01, percent);
slider('pitch', 1, key);
summarize();
const sound = $<HTMLDetailsElement>('sound');
sound.open = chosen.soundOpen;
sound.addEventListener('toggle', () => {
  chosen.soundOpen = sound.open;
  save();
  if (chosen.view === 'chart') draw(); // it fills the height that is left
});
const start = entries.find((entry) => entry.file === chosen.file) ?? entries[0];

for (const [name, { label }] of Object.entries(INSTRUMENTS) as [InstrumentName, { label?: string }][]) {
  if (!label) continue;
  radio('instruments', 'instrument', label, name === chosen.instrument, () => {
    chosen.instrument = name;
    save();
    summarize();
    refresh();
  });
}
for (const [name, label] of Object.entries(VIEWS) as [keyof typeof VIEWS, string][]) {
  radio('views', 'view', label, name === chosen.view, () => {
    chosen.view = name;
    save();
    draw(); // the music goes on
    if (!current) { $('note').textContent = legend(); show(chosenNote); }
  });
}
for (const name of ['ison', 'attractions', 'qualities', 'repeat', 'answer'] as const) {
  const input = $<HTMLInputElement>(name);
  input.checked = chosen[name];
  input.addEventListener('change', () => {
    chosen[name] = input.checked;
    save();
    refresh();
  });
}
[...MODE_NAMES, 'Κλίμακες και χρόες'].forEach((name, i) => {
  const first = entries.find((entry) => entry.mode === i + 1);
  const input = radio('modes', 'mode', name, start.mode === i + 1, () => { if (first) void open(first); });
  input.disabled = !first;
});
$('scores').addEventListener('change', () => {
  const plain = entries.find(({ file }) => file === $<HTMLSelectElement>('scores').value);
  // Another scale is practised in the same way.
  const drill = entries.find(({ file }) => file === chosen.file)?.drill;
  const entry = entries.find((other) => plain?.of && other.of === plain.of && other.drill === drill) ?? plain;
  if (entry) void open(entry);
});
$('drills').addEventListener('change', () => {
  const entry = entries.find(({ file }) => file === $<HTMLSelectElement>('drills').value);
  if (entry) void open(entry);
});
setUp({
  listen(sheet, atOnce) {
    const entry = entryOf(sheet), old = entries.findIndex(({ file }) => file === entry.file);
    if (old < 0) entries.push(entry);
    else entries[old] = entry;
    void open(entry).then(() => { if (atOnce) play(); });
  },
  removed(sheet) {
    const old = entries.findIndex(({ file }) => file === entryOf(sheet).file);
    if (old >= 0) entries.splice(old, 1);
  },
  closed() { void open(entries.find(({ file }) => file === chosen.file) ?? entries.find(({ mode }) => mode === chosen.mode) ?? entries[0]); },
});
onPhoto($<HTMLInputElement>('photo'), (file) => {
  stop();
  readNew(file, chosen.mode === PRACTICE ? 1 : chosen.mode, entries.filter((entry) => entry.sheet).length);
});
$('correct').addEventListener('click', () => {
  const entry = entries.find(({ file }) => file === chosen.file);
  if (!entry?.sheet) return;
  stop();
  correctSheet(entry.sheet);
});
// A damaged sheet must not keep the app from opening.
await open(start).catch(() => open(entries[0]));
playButton.addEventListener('click', () => (current ? stop() : play()));
playButton.disabled = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
addEventListener('resize', () => { draw(); if (!current) show(chosenNote); });
