// The player screen: choose an ήχος, see its phrase at true pitch, and hear it.
import { perform } from './engine.ts';
import type { Performance } from './engine.ts';
import { parseScore } from './neumes.ts';
import type { Score } from './neumes.ts';
import { SAMPLE_RATE } from './synth.ts';
import type { Job } from './worker.ts';

const MODE_NAMES = ['Α΄', 'Β΄', 'Γ΄', 'Δ΄', 'πλ. Α΄', 'πλ. Β΄', 'Βαρύς', 'πλ. Δ΄'];
const STYLES = { sticheraric: 'Στιχηραρικό', heirmologic: 'Ειρμολογικό', papadic: 'Παπαδικό' };
const NOTES: Record<string, string> = { ni: 'Νη', pa: 'Πα', vou: 'Βου', ga: 'Γα', di: 'Δι', ke: 'Κε', zo: 'Ζω' };
const greek = (name: string) => name.replace(/[a-z]+/, (n) => NOTES[n]).replaceAll("'", '΄').replace(',', '');

const BEAT_WIDTH = 34;
const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const playButton = $<HTMLButtonElement>('play');

let score: Score;
let played: Performance;
let bars: SVGElement[] = [];
let audio: AudioContext | undefined;
let source: AudioBufferSourceNode | undefined;
let shown = -1;
/** Goes up on every stop or change, so a late answer from the worker is dropped. */
let request = 0;

const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

function svg(parent: Element, tag: string, attributes: Record<string, string | number>, text = '') {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  e.textContent = text;
  parent.append(e);
  return e;
}

function draw() {
  const degrees = $<SVGElement>('degrees'), melody = $<SVGElement>('melody');
  degrees.replaceChildren();
  melody.replaceChildren();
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
  if ($<HTMLInputElement>('ison').checked) {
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
    bar.addEventListener('click', () => { if (!source) show(i); });
    return bar;
  });
  svg(melody, 'line', { id: 'playhead', x1: -5, x2: -5, y1: 0, y2: height });
  shown = -1;
}

function show(i: number) {
  if (i === shown) return;
  bars[shown]?.classList.remove('now');
  bars[i]?.classList.add('now');
  shown = i;
  const n = played.melody[i];
  if (!n) { $('note').textContent = 'Με κόκκινο: φθόγγοι που αλλάζουν με έλξη.'; return; }
  const change = n.attraction ? `, έλξη ${n.attraction > 0 ? '+' : '−'}${Math.abs(n.attraction)} μόρια (${n.attractionSource!.replace(' (mostly)', '').replace(' with ', ', ')})` : '';
  $('note').textContent = greek(n.name) + change;
}

function movePlayhead(started: number) {
  if (!source || !audio) return;
  const beat = ((audio.currentTime - started - (audio.outputLatency || 0)) * played.tempo) / 60;
  if (beat >= played.beats) return; // the echo is still sounding
  const x = 8 + Math.max(0, beat) * BEAT_WIDTH;
  $('playhead').setAttribute('x1', String(x));
  $('playhead').setAttribute('x2', String(x));
  const scroller = $('scroller');
  scroller.scrollLeft = x - scroller.clientWidth / 3;
  show(played.melody.findLastIndex((n) => n.startBeat <= beat));
  requestAnimationFrame(() => movePlayhead(started));
}

function stop() {
  request++;
  if (source) {
    source.onended = null;
    source.stop();
    source = undefined;
  }
  playButton.disabled = false;
  playButton.textContent = 'Αναπαραγωγή';
  $('playhead')?.setAttribute('x1', '-5');
  $('playhead')?.setAttribute('x2', '-5');
  show(-1);
}

function play() {
  audio ??= new AudioContext();
  void audio.resume(); // must happen inside the tap
  const job: Job = {
    id: ++request,
    score,
    attractions: $<HTMLInputElement>('attractions').checked,
    ison: $<HTMLInputElement>('ison').checked,
    instrument: document.querySelector<HTMLInputElement>('[name=instrument]:checked')!.value as Job['instrument'],
  };
  playButton.disabled = true;
  playButton.textContent = 'Ετοιμάζεται…';
  worker.postMessage(job);
}

worker.onmessage = ({ data }: MessageEvent<{ id: number; samples: Float32Array<ArrayBuffer> }>) => {
  if (data.id !== request || !audio) return;
  const buffer = audio.createBuffer(1, data.samples.length, SAMPLE_RATE);
  buffer.copyToChannel(data.samples, 0);
  source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.onended = stop;
  $('scroller').scrollLeft = 0;
  source.start();
  playButton.disabled = false;
  playButton.textContent = 'Διακοπή';
  movePlayhead(audio.currentTime);
};
worker.onerror = () => {
  stop();
  $('note').textContent = 'Ο ήχος δεν μπόρεσε να δημιουργηθεί.';
};

/** The choices outlive the page: Android may close or rebuild it at any time. */
function save() {
  const chosen = [...document.querySelectorAll<HTMLInputElement>('input')].map((input) => input.checked);
  localStorage.setItem('chosen', JSON.stringify(chosen));
}

function restore() {
  const inputs = document.querySelectorAll<HTMLInputElement>('input');
  const chosen: unknown = JSON.parse(localStorage.getItem('chosen') ?? 'null');
  if (Array.isArray(chosen) && chosen.length === inputs.length) inputs.forEach((input, i) => { input.checked = chosen[i] === true; });
}

function refresh() {
  stop();
  played = perform(score, { attractions: $<HTMLInputElement>('attractions').checked });
  draw();
  show(-1);
  $('note').textContent = $<HTMLInputElement>('attractions').checked
    ? 'Με κόκκινο: φθόγγοι που αλλάζουν με έλξη.' : 'Χωρίς έλξεις: τα φυσικά διαστήματα.';
}

const scores = await Promise.all(MODE_NAMES.map(async (_, i) =>
  parseScore(await (await fetch(`scores/mode${i + 1}.txt`)).text())));

function choose(index: number) {
  score = scores[index];
  $('title').textContent = index === 6 ? 'Ήχος Βαρύς' : `Ήχος ${MODE_NAMES[index]}`;
  $('style').textContent = `${STYLES[score.style]}, άσκηση`;
  $('scroller').scrollLeft = 0;
  refresh();
}

MODE_NAMES.forEach((name, i) => {
  const label = document.createElement('label');
  label.innerHTML = `<input type="radio" name="mode"><span>${name}</span>`;
  const input = label.querySelector('input')!;
  input.checked = i === 0;
  input.addEventListener('change', () => choose(i));
  $('modes').append(label);
});
for (const input of document.querySelectorAll('#controls input')) input.addEventListener('change', refresh);
playButton.addEventListener('click', () => (source ? stop() : play()));
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
document.addEventListener('change', save);
addEventListener('resize', () => { draw(); if (!source) show(-1); });
restore();
choose(Math.max(0, [...document.querySelectorAll<HTMLInputElement>('[name=mode]')].findIndex((input) => input.checked)));
