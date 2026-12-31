// The player screen: shows what is opened, plays it, and keeps the place in it.
// It holds one state: the opened melody and the place in it. A tap makes the next place with `move`, a choice in the
// settings makes a new performance, and the screen and the sound follow from the two.
import { onBaseOf, precede } from '../src/apichima.ts';
import { perform } from '../src/engine.ts';
import { listenTo } from '../src/listen.ts';
import type { Judged, Result } from '../src/listen.ts';
import type { Score } from '../src/neumes.ts';
import { START, beatOf, beatsOf, courseOf, move, noteAt, repeated } from '../src/place.ts';
import type { Course, Move, Place } from '../src/place.ts';
import { withLatest } from '../src/search.ts';
import { niHzAt } from '../src/synth.ts';
import { page } from '../src/page.ts';
import { arrange, placeAt, turns } from '../src/turns.ts';
import * as chart from './chart-view.ts';
import { LIMITS, choose, chosen, onChoice } from './choices.ts';
import { $, write } from './draw.ts';
import { onKnob } from './gestures.ts';
import { closeMicrophone, openMicrophone, sungNow } from './microphone.ts';
import { intervals, modeName, titleOf } from './names.ts';
import * as neumes from './neume-view.ts';
import * as playback from './playback.ts';
import { PRACTICE, apichimaBefore, drillsOf, find, plainOf, scoreOf } from './scores.ts';
import type { Entry } from './scores.ts';
import { openSign } from './sign-panel.ts';
import { inLanguage, noteText, words } from './words.ts';

const say = words.player;
/** How long the result of an answer stays in sight. */
const RESULT_MS = 3500;
/** How many of the melodies opened last are remembered. */
const RECENT = 10;

/** What is opened. */
interface Opened {
  entry: Entry;
  score: Score;
  /** What gives the ἦχος first, if the user wants it. */
  apichima: Awaited<ReturnType<typeof apichimaBefore>>;
}
let opened: Opened;
/** The score as it sounds with what is chosen now. */
let course: Course;
let place = START;
/** The user is dragging the line of time. */
let seeking = false;

const seek = $<HTMLInputElement>('seek');
const isPractice = () => opened.entry.mode === PRACTICE;

function clock(beat: number) {
  const seconds = Math.round((beat * 60) / course.played.tempo);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const legend = () => (!chosen.chart ? say.tapOne : isPractice() ? say.numbersAreMoria
  : chosen.attractions ? say.hollowIsMoved : say.noneMoved);

/** Moves the clock and the line of time. */
function showTime(beat: number) {
  if (!seeking) seek.value = String(beat);
  const time = clock(beat);
  if ($('now').textContent === time) return;
  $('now').textContent = time;
  seek.ariaValueText = say.timeOf(time, $('length').textContent!);
}

/** Lights the note of the place, and says its name. */
function show(next: Place, before = '') {
  for (const view of [neumes, chart]) view.light(next.lit, place.lit);
  place = next;
  const n = course.played.melody[place.lit];
  // Beside the answer of the singer there is no room for more.
  const text = !n ? legend() : before + noteText(n.name) + (n.attraction && !before ? say.moved(n.attraction) : '');
  if ($('note').textContent !== text) $('note').textContent = text;
}

/** Shades what will be repeated. */
function shade() {
  const [start, end] = chosen.repeat ? repeated(course, place) : [0, 0];
  neumes.shade((note) => beatOf(course, note) >= start && beatOf(course, note) < end);
  $('repeat-what').textContent = place.stretch ? say.stretch : say.phrase;
}

function draw() {
  if (!opened) return; // the app is still starting
  const { played, phrases } = course;
  $('page').hidden = chosen.chart;
  $('chart').hidden = !chosen.chart;
  if (chosen.chart) chart.draw(played, { ison: chosen.ison, intervals: isPractice(), tapped });
  // Practice is παραλλαγή: the notes are sung by name.
  else neumes.draw(opened.score, played, { names: chosen.names || isPractice(), attractions: chosen.attractionSigns, phrases });
  show(place);
  shade();
}

function showState() {
  const playing = playback.state() === 'playing';
  if (!playing) $('play').ariaBusy = 'false';
  $('play').classList.toggle('playing', playing);
  $('play').lastElementChild!.textContent = playing ? say.pause : say.play;
  $('note').ariaLive = playing ? 'off' : 'polite'; // a screen reader must not speak every note over the music
}

/** Marks how the singer reached each note, on the page. */
function mark(judged: Judged[]) {
  for (const { note, verdict, off } of judged) if (verdict !== 'silent') neumes.mark(note, verdict, off > 0 ? '↓' : '↑');
}

/** Ends the sound. The next one starts from the chosen note. */
export function halt() {
  playback.end();
  closeMicrophone();
  $('page').classList.remove('yours');
  chart.follow();
  showState();
  if (!opened) return;
  show(move(place, { to: 'rest' }, course));
  showTime(beatOf(course, place.from));
}

/** The melody before it, on the pitch of this one. */
function sungFirst() {
  if (!opened.apichima) return undefined;
  const { score, asWritten } = opened.apichima, alone = perform(score, chosen);
  return asWritten ? alone : onBaseOf(course.played, alone);
}

/** `opening` is for a melody that has not begun: the ἀπήχημα and the count come first. */
export function play(beat = beatOf(course, place.from), opening = false) {
  const { played } = course, { ison, instrument, repeat, answer, ramp } = chosen;
  const list = turns(opened.score, played, beat, {
    repeat, answer, ramp, countIn: opening && chosen.countIn, stretch: place.stretch && beatsOf(course, place.stretch),
  });
  const niHz = niHzAt(chosen.pitch);
  const first = opening && place.from < 0 ? sungFirst() : undefined, melody = arrange(played, list, chosen.beat);
  const { arrangement, lead } = first ? precede(first, melody) : { arrangement: melody, lead: 0 };

  const singer = chosen.listen && answer ? listenTo(played, niHz) : undefined;
  // Open only while a melody plays that listens.
  if (singer) void openMicrophone();
  else closeMicrophone();
  let result = '', until = 0;
  const tell = (ended?: Result) => {
    if (!ended) return;
    mark(ended.judged);
    result = say.reached(ended.right, ended.all);
    until = performance.now() + RESULT_MS;
  };
  playback.start({ performance: arrangement, ison, instrument, niHz }, {
    at(now) {
      $('play').ariaBusy = 'false';
      if (now < lead) {
        if (!seeking && $('note').textContent !== say.apichima) $('note').textContent = say.apichima;
        return;
      }
      const here = placeAt(list, now - lead);
      if (!here || seeking) return; // afterwards the echo is still sounding
      const note = noteAt(course, here.beat);
      $('page').classList.toggle('yours', here.yours);
      show(move(place, { to: 'heard', note }, course), here.yours ? say.yours : '');
      if (!here.yours) tell(singer?.end());
      else if (singer) {
        const { begins, judged, off } = singer.hear(note, here.beat, sungNow());
        if (begins) neumes.clearMarks();
        mark(judged);
        if (off !== undefined) $('note').textContent = noteText(course.played.melody[note].name) + say.sung(off);
      }
      if (performance.now() < until) $('note').textContent = result;
      if (here.count) $('note').textContent = String(here.count);
      showTime(here.beat);
      if (chosen.chart) chart.follow(here.beat);
      else neumes.follow(place.lit);
    },
    over(failed) {
      halt();
      tell(singer?.end());
      if (performance.now() < until) $('note').textContent = result;
      if (failed) $('note').textContent = say.noSound;
    },
  });
  showState();
  $('play').ariaBusy = 'true'; // until the first sound
  shade();
}

export function pause() {
  playback.pause();
  closeMicrophone();
  showState();
}

/** Goes to another place. The melody goes on from there if it is playing. */
function go(to: Move) {
  const playing = playback.state() === 'playing', next = move(place, to, course);
  for (const view of [neumes, chart]) view.lookAgain();
  if (next === place) return;
  show(next);
  halt();
  if (playing) play();
  else {
    neumes.follow(Math.max(0, place.from));
    shade();
  }
}
const tapped = (note: number) => go({ to: 'note', note });

/** Takes up a changed choice. A melody that is playing goes on from the note it had reached; a paused one stays there. */
function refresh() {
  if (!opened) return;
  const state = playback.state(), { lit } = place;
  if (state === 'paused') place = move(place, { to: 'rest here' }, course);
  playback.end();
  const played = perform(opened.score, chosen);
  course = courseOf(opened.score, played);
  seek.max = String(played.beats);
  $('length').textContent = clock(played.beats);
  if (!chosen.repeat) place = move(place, { to: 'whole' }, course);
  const { scrollTop } = $('page');
  draw();
  $('page').scrollTop = scrollTop;
  if (state === 'playing') play(beatOf(course, lit), lit < 0); // it was still at the ἀπήχημα
  else halt();
  shade();
}

/** The ways to walk the opened scale, those the hymns need most first. */
function listDrills() {
  const list = $<HTMLSelectElement>('drills'), { entry } = opened, ways = entry.of ? drillsOf(entry) : [];
  list.replaceChildren(...[true, false].map((common) => {
    const group = document.createElement('optgroup');
    group.label = common ? say.common : say.rare;
    group.append(...ways.filter(({ drill }) => drill!.common === common)
      .map(({ drill, file }) => new Option(inLanguage(drill!.label), file, false, file === entry.file)));
    return group;
  }));
  list.hidden = !ways.length;
  $('correct').hidden = !entry.sheet;
  $('extra').hidden = list.hidden && !entry.sheet;
}

const chosenApichima = async (entry: Entry) => (chosen.apichima ? apichimaBefore(entry, chosen.apichima) : undefined);

async function changeApichima() {
  const { entry } = opened, { apichima: size } = chosen, apichima = await chosenApichima(entry);
  if (entry !== opened.entry || size !== chosen.apichima) return; // another choice was made meanwhile
  opened = { ...opened, apichima };
  if (place.lit < 0 && playback.state() !== 'none') refresh(); // the one before is sounding
}

let wanted: Entry;
export async function open(entry: Entry) {
  wanted = entry;
  const [score, apichima] = await Promise.all([scoreOf(entry), chosenApichima(entry)]);
  if (wanted !== entry) return; // another score was chosen meanwhile
  perform(score, chosen); // a score that cannot be played must not replace the one that is open
  playback.end();
  opened = { entry, score, apichima };
  place = START;
  choose({ file: entry.file, mode: entry.mode, recent: withLatest(chosen.recent, plainOf(entry).file, RECENT) });
  const practice = isPractice();
  write($('title'), practice ? titleOf(entry) : modeName(entry.mode)).classList.toggle('long', practice);
  write($('style'), practice ? intervals(perform(await scoreOf(plainOf(entry)))) : titleOf(entry));
  $('scroller').scrollLeft = 0;
  listDrills();
  refresh();
  $('page').scrollTop = 0;
}
/** Opens the panel about one sign of the page. */
const explainFrom = (at: number) => openSign(page(opened.score, course.played), at, course.played, {
  play(note) {
    tapped(note);
    if (playback.state() !== 'playing') play();
  },
  repeat(to) {
    show(move(place, to, course));
    choose({ repeat: true });
    go({ to: 'note', note: place.from });
  },
});
/** The sign that carries the note of the place, or the first that has one. */
function explainHere() {
  const note = Math.max(0, place.lit, place.from);
  const at = page(opened.score, course.played).findIndex((sign) => sign.kind === 'neume' && note >= sign.first && note < sign.first + sign.count);
  if (at >= 0) explainFrom(at); // a sheet whose lines are all left out has none
}

/** What is opened now. */
export const openedEntry = () => opened.entry;

export function setUpPlayer() {
  neumes.setUpPage({
    tapped,
    held: explainFrom,
    resized(size) {
      choose({ size });
      neumes.resize(chosen.size); // it goes by steps, and the fingers do not
    },
  }, [LIMITS.size.from, LIMITS.size.to]);
  neumes.resize(chosen.size);
  onChoice(['size'], () => neumes.resize(chosen.size));
  onChoice(['instrument', 'speed', 'pitch', 'ison', 'attractions', 'qualities', 'beat', 'countIn', 'ramp', 'repeat', 'answer', 'listen'], refresh);
  onChoice(['listen'], () => { if (!chosen.listen) neumes.clearMarks(); });
  onChoice(['names', 'attractionSigns', 'chart'], draw); // the music goes on
  onChoice(['apichima'], () => void changeApichima());
  addEventListener('resize', draw);

  $('drills').addEventListener('change', () => {
    const entry = find($<HTMLSelectElement>('drills').value);
    if (entry) void open(entry);
  });
  $('play').addEventListener('click', () => {
    if (playback.state() === 'playing') pause();
    else if (playback.state() === 'paused') {
      if (chosen.listen && chosen.answer) void openMicrophone();
      playback.resume();
      showState();
    } else play(undefined, true);
  });
  $('explain').addEventListener('click', explainHere);
  $('to-start').addEventListener('click', () => {
    go({ to: 'beginning' });
    $('page').scrollTop = 0;
  });
  for (const [id, way] of [['back-phrase', -1], ['on-phrase', 1]] as const) {
    $(id).addEventListener('click', () => go({ to: 'phrase', way, playing: playback.state() === 'playing' }));
  }
  onKnob(seek);
  seek.addEventListener('input', () => {
    seeking = true;
    for (const view of [neumes, chart]) view.lookAgain();
    const beat = Number(seek.value);
    show(move(place, { to: 'heard', note: noteAt(course, beat) }, course));
    neumes.follow(place.lit);
    showTime(beat);
  });
  seek.addEventListener('change', () => {
    seeking = false;
    go({ to: 'note', note: noteAt(course, Number(seek.value)) });
  });
}
