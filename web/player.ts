// The player screen: shows what is opened, plays it, and keeps the place in it.
import { onBaseOf, precede } from '../src/apichima.ts';
import { perform } from '../src/engine.ts';
import type { Performance } from '../src/engine.ts';
import type { Score } from '../src/neumes.ts';
import type { Cell } from '../src/page.ts';
import { judge, moriaOf, offBy } from '../src/listen.ts';
import type { Heard } from '../src/listen.ts';
import { DEFAULT_NI_HZ } from '../src/synth.ts';
import { arrange, phrases, placeAt, turns } from '../src/turns.ts';
import * as chart from './chart-view.ts';
import { chosen, save } from './choices.ts';
import { $, drawingOf, el, noteText, placeDrawing } from './draw.ts';
import { isHeld, openDrone, releaseDrone, setUpDrone } from './drone.ts';
import { explain } from './explain.ts';
import { PRACTICE, apichimaBefore, choose as chooseMelody, drillsOf, dropSheet, find, first, intervals, keepSheet, modeName, plainOf, scoreOf, setUpLibrary, sheetCount } from './library.ts';
import type { Entry } from './library.ts';
import { closeMicrophone, openMicrophone, sungNow } from './microphone.ts';
import * as neumes from './neume-view.ts';
import { closePanel, openPanel } from './panel.ts';
import { onInterruption } from './phone.ts';
import * as playback from './playback.ts';
import { correctSheet, onPhoto, readNew, setUp as setUpReader } from './read.ts';
import { radio, setUpSettings, showSize, showSwitch, sizeLimits } from './settings.ts';
import { setUpUpdates } from './updates.ts';
import { inLanguage, words } from './words.ts';

const say = words.player;
/** Within this time of its start, «Πίσω» goes to the phrase before. */
const JUST_BEGUN = 1.5;
/** How long the result of an answer stays in sight. */
const RESULT_MS = 3500;

let opened: Entry;
let score: Score;
let played: Performance;
/** What gives the ἦχος first, if the user wants it. */
let apichima: Awaited<ReturnType<typeof apichimaBefore>>;
/** In beats. */
let parts: [number, number][] = [];
/** The note that is lit; -1 for none. */
let shown = -1;
/** The note to start from; -1 for the beginning. */
let from = -1;
/** The notes to repeat instead of a phrase, first and last. */
let stretch: [number, number] | undefined;
/** The user is dragging the line of time. */
let seeking = false;

const seek = $<HTMLInputElement>('seek');
const beatOf = (note: number) => played.melody[note]?.startBeat ?? 0;
const endOf = (note: number) => played.melody[note + 1]?.startBeat ?? played.beats;
const noteAt = (beat: number) => played.melody.findLastIndex((n) => n.startBeat <= beat + 1e-9);
const partAt = (beat: number) => parts.findLastIndex(([start]) => start <= beat + 1e-9);

function clock(beat: number) {
  const seconds = Math.round((beat * 60) / played.tempo);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const legend = () => (!chosen.chart ? say.tapOrHold : opened.mode === PRACTICE ? say.numbersAreMoria
  : chosen.attractions ? say.redIsMoved : say.noneMoved);

/** Moves the clock and the line of time. */
function showTime(beat: number) {
  if (!seeking) seek.value = String(beat);
  const time = clock(beat);
  if ($('now').textContent === time) return;
  $('now').textContent = time;
  seek.ariaValueText = say.timeOf(time, $('length').textContent!);
}

function show(note: number, before = '') {
  for (const view of [neumes, chart]) view.light(note, shown);
  shown = note;
  const n = played.melody[note];
  const text = !n ? legend() : before + noteText(n.name) + (n.attraction ? say.moved(n.attraction) : '');
  if ($('note').textContent !== text) $('note').textContent = text;
}

/** Shades what will be repeated. */
function shade() {
  const beat = beatOf(shown < 0 ? from : shown);
  const [start, end] = !chosen.repeat ? [0, 0] : stretch ? [beatOf(stretch[0]), endOf(stretch[1])] : parts[partAt(beat)] ?? [0, 0];
  neumes.shade((note) => beatOf(note) >= start && beatOf(note) < end);
  $('repeat-what').textContent = stretch ? say.stretch : say.phrase;
}

function draw() {
  $('page').hidden = chosen.chart;
  $('chart').hidden = !chosen.chart;
  if (chosen.chart) chart.draw(played, { ison: chosen.ison, intervals: opened.mode === PRACTICE, tapped: goTo });
  // Practice is παραλλαγή: the notes are sung by name.
  else neumes.draw(score, played, { names: chosen.names || opened.mode === PRACTICE, attractions: chosen.attractionSigns, phrases: parts });
  const lit = shown;
  shown = -1;
  show(lit);
  shade();
}

function showState() {
  const playing = playback.state() === 'playing';
  $('play').classList.toggle('playing', playing);
  $('play').lastElementChild!.textContent = playing ? say.pause : say.play;
  $('note').ariaLive = playing ? 'off' : 'polite'; // a screen reader must not speak every note over the music
}

/** Follows the singer through the answers of one playing. */
function listener(niHz: number) {
  let heard: Heard[] = [], next = -1, last = -1, right = 0, all = 0;
  const settle = (upTo: number) => {
    for (; next >= 0 && next <= last && endOf(next) <= upTo; next++) {
      const { verdict, off } = judge(next, played.melody[next], heard);
      all++;
      if (verdict === 'silent') continue;
      if (verdict === 'reached') right++;
      neumes.mark(next, verdict, off > 0 ? '↓' : '↑');
    }
  };
  return {
    /** The singer's turn, at a beat of the melody. Returns what to say about the voice. */
    hear(beat: number, context: AudioContext): string {
      const note = noteAt(beat);
      if (next < 0) {
        neumes.clearMarks();
        next = note;
        heard = [];
        right = all = 0;
      }
      last = note;
      const hz = sungNow(context);
      if (hz) heard.push({ beat, moria: moriaOf(hz, niHz) });
      settle(beat);
      const { startBeat, beats } = played.melody[note];
      if (!hz || beat < startBeat + beats / 4) return ''; // the voice is still on its way
      const off = Math.round(offBy(moriaOf(hz, niHz), played.melody[note].moria));
      return say.sung(off);
    },
    /** The singer's turn is over. Returns the result once. */
    result(): string {
      if (next < 0) return '';
      settle(Infinity);
      next = -1;
      return say.reached(right, all);
    },
  };
}

/** Ends the sound. The next one starts from the chosen note. */
function halt() {
  playback.end();
  closeMicrophone();
  $('page').classList.remove('yours');
  chart.follow();
  showState();
  if (!played) return;
  show(from);
  showTime(beatOf(from));
}

/** The melody before it, on the pitch of this one. */
function sungFirst() {
  if (!apichima) return undefined;
  const alone = perform(apichima.score, chosen);
  return apichima.asWritten ? alone : onBaseOf(played, alone);
}

/** `opening` is for a melody that has not begun: the ἀπήχημα and the count come first. */
function play(beat: number, opening = false) {
  const list = turns(score, played, beat, {
    repeat: chosen.repeat, answer: chosen.answer, ramp: chosen.ramp, countIn: opening && chosen.countIn,
    stretch: stretch && [beatOf(stretch[0]), endOf(stretch[1])],
  });
  const { ison, instrument } = chosen, niHz = DEFAULT_NI_HZ * 2 ** (chosen.pitch / 12);
  const voice = chosen.listen && chosen.answer ? listener(niHz) : undefined;
  let result = '', until = 0;
  if (voice) void openMicrophone(); // open only while a melody plays
  const first = opening && from < 0 ? sungFirst() : undefined, melody = arrange(played, list, chosen.beat);
  const { arrangement, lead } = first ? precede(first, melody) : { arrangement: melody, lead: 0 };
  playback.start({ performance: arrangement, ison, instrument, niHz }, {
    at(now, context) {
      if (now < lead) {
        if (!seeking && $('note').textContent !== say.apichima) $('note').textContent = say.apichima;
        return;
      }
      const place = placeAt(list, now - lead);
      if (!place || seeking) return; // afterwards the echo is still sounding
      $('page').classList.toggle('yours', place.yours);
      const said = place.yours && voice?.hear(place.beat, context);
      const total = !place.yours && voice?.result();
      if (total) { result = total; until = performance.now() + RESULT_MS; }
      show(noteAt(place.beat), place.yours ? say.yours : '');
      if (said) $('note').textContent += said;
      if (performance.now() < until) $('note').textContent = result;
      if (place.count) $('note').textContent = String(place.count);
      showTime(place.beat);
      if (chosen.chart) chart.follow(place.beat);
      else neumes.follow(shown);
    },
    over(failed) {
      halt();
      result = voice?.result() || (performance.now() < until ? result : '');
      if (result) $('note').textContent = result;
      if (failed) $('note').textContent = say.noSound;
    },
  });
  showState();
  shade();
}

function pause() {
  playback.pause();
  closeMicrophone();
  showState();
}

/** The melody starts at this note, or goes on from there if it is playing. */
function goTo(note: number) {
  const playing = playback.state() === 'playing';
  if (stretch && (note < stretch[0] || note > stretch[1])) stretch = undefined;
  from = note;
  halt();
  if (playing) play(beatOf(note));
  else {
    neumes.follow(note);
    shade();
  }
}

function skip(way: 1 | -1) {
  const beat = Math.max(0, beatOf(shown)), here = partAt(beat);
  const into = ((beat - parts[here][0]) * 60) / played.tempo;
  const back = into > (playback.state() === 'playing' ? JUST_BEGUN : 0) ? here : here - 1;
  const next = parts[way > 0 ? here + 1 : Math.max(0, back)];
  if (next) goTo(noteAt(next[0]));
}

/** Takes up a changed choice. A melody that is playing goes on from the note it had reached; a paused one stays there. */
function refresh() {
  const state = playback.state(), reached = shown;
  if (state === 'paused') from = reached;
  playback.end();
  played = perform(score, chosen);
  seek.max = String(played.beats);
  $('length').textContent = clock(played.beats);
  if (!chosen.repeat) stretch = undefined;
  parts = phrases(score, played);
  const { scrollTop } = $('page');
  shown = -1;
  draw();
  $('page').scrollTop = scrollTop;
  if (state === 'playing') play(beatOf(reached), reached < 0); // it was still at the ἀπήχημα
  else halt();
  shade();
}

/** The ways to walk the opened scale, those the hymns need most first. */
function listDrills() {
  const list = $<HTMLSelectElement>('drills'), ways = opened.of ? drillsOf(opened) : [];
  list.replaceChildren(...[true, false].map((common) => {
    const group = document.createElement('optgroup');
    group.label = common ? say.common : say.rare;
    group.append(...ways.filter(({ drill }) => drill!.common === common)
      .map(({ drill, file }) => new Option(inLanguage(drill!.label), file, false, file === opened.file)));
    return group;
  }));
  list.hidden = !ways.length;
  $('correct').hidden = !opened.sheet;
  $('extra').hidden = list.hidden && !opened.sheet;
}

const chosenApichima = async (entry: Entry) => (chosen.apichima ? apichimaBefore(entry, chosen.apichima) : undefined);

async function changeApichima() {
  const entry = opened, { apichima: size } = chosen, found = await chosenApichima(entry);
  if (entry !== opened || size !== chosen.apichima) return; // another choice was made meanwhile
  apichima = found;
  if (shown < 0 && playback.state() !== 'none') refresh(); // the one before is sounding
}

let wanted: Entry;
async function open(entry: Entry) {
  wanted = entry;
  const [found, before] = await Promise.all([scoreOf(entry), chosenApichima(entry)]);
  if (wanted !== entry) return; // another score was chosen meanwhile
  perform(found, chosen); // a score that cannot be played must not replace the one that is open
  playback.end();
  opened = entry;
  score = found;
  apichima = before;
  from = shown = -1;
  stretch = undefined;
  Object.assign(chosen, { file: entry.file, mode: entry.mode });
  save();
  const practice = entry.mode === PRACTICE;
  $('title').textContent = practice ? inLanguage(entry.title) : modeName(entry.mode);
  $('style').textContent = practice ? intervals(perform(await scoreOf(plainOf(entry)))) : inLanguage(entry.title);
  $('scroller').scrollLeft = 0;
  listDrills();
  refresh();
  $('page').scrollTop = 0;
}

/** What the sign means, and what can be done from it. */
function openSign(sign: Cell) {
  const { title, lines } = explain(sign, played);
  $('sign-title').textContent = title;
  $('sign-text').replaceChildren(...lines.map((line) => el('p', '', line)));
  const drawing = drawingOf(sign), picture = $<SVGElement>('sign-picture');
  picture.setAttribute('width', `${drawing.width}em`);
  picture.setAttribute('height', '1.95em');
  picture.replaceChildren();
  placeDrawing(picture, drawing, 0, 1.95, 1, 'em');
  const notes = sign.kind === 'neume' && sign.count ? [sign.first, sign.first + sign.count - 1] : undefined;
  $('sign-stretch').hidden = !notes;
  const repeat = (first: number, last: number) => {
    stretch = [first, last];
    chosen.repeat = true;
    showSwitch('repeat');
    save();
    closePanel('sign');
    goTo(first);
  };
  const lastOf = (note: number) => played.melody.findLastIndex((n) => n.startBeat < parts[partAt(beatOf(note))][1]);
  $('from-here').onclick = () => { if (notes) repeat(notes[0], stretch && stretch[1] >= notes[0] ? stretch[1] : lastOf(notes[0])); };
  $('to-here').onclick = () => { if (notes) repeat(stretch && stretch[0] <= notes[0] ? stretch[0] : noteAt(parts[partAt(beatOf(notes[0]))][0]), notes[1]); };
  openPanel('sign');
}

// Android enlarges every text by the size chosen in the phone's settings.
const probe = el('span', 'hidden', 'Α');
probe.style.cssText = 'height: auto; font: 20px/20px serif';
document.body.append(probe);
const textScale = probe.offsetHeight / 20;
document.documentElement.style.setProperty('--text-scale', String(textScale));
document.documentElement.classList.toggle('large-text', textScale > 1.2);
probe.remove();

neumes.setUpPage({
  tapped: goTo,
  held: openSign,
  resized(size) {
    showSize(size);
    neumes.resize(chosen.size);
    save();
  },
}, sizeLimits());
setUpSettings({
  sound: refresh, apichima: () => void changeApichima(), page: draw, size: neumes.resize,
  language() {
    sessionStorage.setItem('open', 'settings'); // every text is written once, when the page loads
    location.reload();
  },
  async listen(on) {
    if (on) return openMicrophone(); // asks the user; it is let go again until the melody plays
    neumes.clearMarks();
    return true;
  },
});
setUpUpdates();
neumes.resize(chosen.size);
setUpDrone();
setUpLibrary({
  // Another scale is practised in the same way.
  open: (entry) => void open(drillsOf(entry).find(({ drill }) => drill === opened.drill) ?? entry),
  correct(sheet) { halt(); correctSheet(sheet); },
  isokratima() { halt(); openDrone(); },
}, radio);
setUpReader({
  listen(sheet, atOnce) { void open(keepSheet(sheet)).then(() => { if (atOnce) play(0, true); }); },
  removed: dropSheet,
  closed() { void open(find(chosen.file) ?? first()); },
});

$('open-choose').addEventListener('click', () => chooseMelody(opened));
$('open-sound').addEventListener('click', () => openPanel('sound'));
$('open-settings').addEventListener('click', () => openPanel('settings'));
$<HTMLInputElement>('chart-view').checked = chosen.chart;
$('chart-view').addEventListener('change', () => {
  chosen.chart = $<HTMLInputElement>('chart-view').checked;
  save();
  draw(); // the music goes on
});
$('drills').addEventListener('change', () => {
  const entry = find($<HTMLSelectElement>('drills').value);
  if (entry) void open(entry);
});
$('correct').addEventListener('click', () => {
  if (!opened.sheet) return;
  halt();
  correctSheet(opened.sheet);
});
onPhoto($<HTMLInputElement>('photo'), (file) => {
  halt();
  readNew(file, opened.mode === PRACTICE ? 1 : opened.mode, sheetCount());
});

const start = find(chosen.file) ?? first();
// A damaged sheet must not keep the app from opening.
await open(start).catch(() => open(first()));

const playButton = $<HTMLButtonElement>('play');
playButton.addEventListener('click', () => {
  if (playback.state() === 'playing') pause();
  else if (playback.state() === 'paused') {
    if (chosen.listen && chosen.answer) void openMicrophone();
    playback.resume();
    showState();
  }
  else play(beatOf(from), true);
});
playButton.disabled = false;
$('to-start').addEventListener('click', () => {
  goTo(0);
  from = -1;
  if (playback.state() === 'none') show(-1);
  $('page').scrollTop = 0;
});
$('back-phrase').addEventListener('click', () => skip(-1));
$('on-phrase').addEventListener('click', () => skip(1));
seek.addEventListener('input', () => {
  seeking = true;
  const beat = Number(seek.value);
  show(noteAt(beat));
  neumes.follow(shown);
  showTime(beat);
});
seek.addEventListener('change', () => {
  seeking = false;
  goTo(noteAt(Number(seek.value)));
});
onInterruption(() => { if (isHeld()) releaseDrone(); else pause(); });
addEventListener('resize', draw);
if (sessionStorage.getItem('open') === 'settings') openPanel('settings', true);
sessionStorage.removeItem('open');
