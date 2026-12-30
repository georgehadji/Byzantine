// The melody as a chart of its true pitches over time.
import type { Performance } from '../src/engine.ts';
import { $, svg } from './draw.ts';
import { onOwnWay } from './gestures.ts';
import { glide, isCalm } from './glide.ts';
import { noteText, words } from './words.ts';

const BEAT_WIDTH = 34;
/** Two lines closer than this leave no room for a number between them. */
const ROOM = 13;
let bars: SVGElement[] = [];
const scroller = $('scroller');
/** Moves the chart after the melody. */
const carry = glide((x) => { scroller.scrollLeft = x; });
const user = onOwnWay(scroller, carry.stop);

export interface ChartOptions {
  ison: boolean;
  /** Write the μόρια between the lines, as for a scale. */
  intervals: boolean;
  tapped: (note: number) => void;
}

export function draw(played: Performance, { ison, intervals, tapped }: ChartOptions) {
  const degrees = $<SVGElement>('degrees'), melody = $<SVGElement>('melody');
  degrees.replaceChildren();
  melody.replaceChildren();
  for (const e of [degrees, melody]) e.setAttribute('height', '0'); // the old drawing would hold the chart open
  const height = $('chart').clientHeight - 2;
  const all = [...played.melody, ...played.ison].map((n) => n.moria);
  const low = Math.min(...all), high = Math.max(...all);
  const y = (moria: number) => height - 24 - ((moria - low) / (high - low || 1)) * (height - 48);
  const width = played.beats * BEAT_WIDTH + 24;
  melody.setAttribute('width', String(width));
  for (const e of [degrees, melody]) e.setAttribute('height', String(height));

  const natural = [...new Map(played.melody.map((n) => [n.moria - n.attraction - n.accidental, n.name]))].sort(([a], [b]) => a - b);
  natural.forEach(([moria, name], i) => {
    svg(degrees, 'text', { x: 8, y: y(moria) }, noteText(name));
    svg(melody, 'line', { class: 'degree', x1: 0, x2: width, y1: y(moria), y2: y(moria) });
    const below = natural[i - 1]?.[0];
    if (intervals && below !== undefined && y(below) - y(moria) >= ROOM) {
      svg(degrees, 'text', { class: 'interval', x: 40, y: y((moria + below) / 2), 'text-anchor': 'end' }, String(moria - below));
    }
  });
  scroller.ariaLabel = words.player.chartOf(noteText(natural[0][1]), noteText(natural.at(-1)![1]));
  if (ison) {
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
    bar.addEventListener('click', () => tapped(i));
    return bar;
  });
  svg(melody, 'line', { id: 'playhead', x1: -5, x2: -5, y1: 0, y2: height });
}

export function light(note: number, before: number) {
  bars[before]?.classList.remove('now');
  bars[note]?.classList.add('now');
}

/** The user asked for a place in the melody, so the chart goes there again. */
export const lookAgain = () => user.over();

/** Moves the line that shows where the melody is. Without a beat it goes out of sight. */
export function follow(beat?: number) {
  const x = beat === undefined ? -5 : 8 + beat * BEAT_WIDTH;
  for (const end of ['x1', 'x2']) $('playhead')?.setAttribute(end, String(x));
  if (beat === undefined) return;
  if (user.looks()) return;
  const target = Math.min(scroller.scrollWidth - scroller.clientWidth, Math.max(0, x - scroller.clientWidth / 3));
  if (isCalm()) { carry.hold(target); return; }
  if (!carry.moves()) carry.hold(scroller.scrollLeft); // the user may have left it elsewhere
  carry.to(target);
}
