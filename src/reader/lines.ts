// Finds the lines of neumes on a page and straightens each one. Lines of words have no long flat strokes,
// so the ὀλίγα and ἴσα alone show where the neumes stand.
import { evenLight, findInk, findShapes, resize, shrink } from './image.ts';
import type { Gray, Shape } from './image.ts';

/** Every line is brought to this size: the width of an ὀλίγον, in points. */
export const UNIT = 64;
/** Where the ὀλίγα stand in a line's picture, from its top, and how high the picture is. */
export const BASELINE = 58;
export const LINE_HEIGHT = 128;

/** The longest side looked at. A page has about 14 signs across, so each is still over 60 points wide. */
const LONGEST = 2600;

export interface Line {
  /** The line alone: level, at the common size, black on white. */
  image: Gray;
  /** Where a point of the line's picture is in the given picture, as shares of its width and height. */
  place: (x: number, y: number) => [x: number, y: number];
}

const median = (list: number[], share = 0.5) => list.toSorted((a, b) => a - b)[Math.floor(list.length * share)];

interface Stroke { x: number; y: number; w: number; h: number; slope: number }

/** Long flat strokes: ὀλίγα, the bodies of ἴσα and πεταστές. The slope comes from the ink itself. */
function flatStrokes(shapes: Shape[], least: number, most: number): Stroke[] {
  const strokes: Stroke[] = [];
  for (const s of shapes) {
    if (s.w < least || s.w > most || s.w < 2 * s.h) continue;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let y = 0; y < s.h; y++) {
      for (let x = 0; x < s.w; x++) if (s.mask[y * s.w + x]) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
    }
    const slope = (sxy - (sx * sy) / s.area) / (sxx - (sx * sx) / s.area);
    // On a page held askew the box of a flat stroke is high, so its height is measured across the stroke.
    let top = Infinity, bottom = -Infinity;
    for (let y = 0; y < s.h; y++) {
      for (let x = 0; x < s.w; x++) if (s.mask[y * s.w + x]) { top = Math.min(top, y - slope * x); bottom = Math.max(bottom, y - slope * x); }
    }
    const h = bottom - top + 1;
    if (s.w < 3 * h || s.area < 0.35 * s.w * h) continue;
    strokes.push({ x: s.x + sx / s.area, y: s.y + sy / s.area, w: s.w, h, slope });
  }
  return strokes;
}

/** The common width of an ὀλίγον: books have a long and a short one, and this is the long one. */
function strokeWidth(shapes: Shape[]): number | undefined {
  const flat = flatStrokes(shapes, 16, LONGEST / 6).filter((s) => s.w > 4.5 * s.h);
  if (flat.length < 4) return undefined;
  // Dirt and rules on the page are flat too, but few of them agree on a width.
  let best = 0, width = 0;
  for (const { w } of flat) {
    const near = flat.filter((s) => s.w > w * 0.88 && s.w <= w * 1.06).length * Math.sqrt(w);
    if (near > best) { best = near; width = w; }
  }
  return median(flat.map((s) => s.w).filter((w) => w > width * 0.88 && w <= width * 1.06));
}

/**
 * How far the lines lean. Two strokes of one line agree with most other such pairs about the direction, two of
 * different lines agree with nobody. A stroke's own slope would mislead: the body of an ἴσον leans.
 */
function tiltOf(strokes: Stroke[]): number {
  const STEP = 0.01, votes = new Float64Array(51);
  for (const a of strokes) {
    for (const b of strokes) {
      const across = b.x - a.x, slope = (b.y - a.y) / across;
      if (across > 0.8 * UNIT && across < 6 * UNIT && Math.abs(slope) < 0.24) votes[Math.round(slope / STEP) + 25] += across;
    }
  }
  const near = (i: number) => (votes[i - 1] ?? 0) + votes[i] + (votes[i + 1] ?? 0);
  let best = 25;
  for (let i = 0; i < votes.length; i++) if (near(i) > near(best)) best = i;
  if (!near(best)) return median(strokes.map((s) => s.slope));
  return ((best - 25) + ((votes[best + 1] ?? 0) - (votes[best - 1] ?? 0)) / near(best)) * STEP;
}

function turn(image: Gray, slope: number): Gray {
  const cos = 1 / Math.hypot(1, slope), sin = slope * cos;
  const { width, height } = image, data = new Uint8Array(width * height).fill(255);
  const sample = sampler(image);
  const cx = width / 2, cy = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - cx, dy = y - cy;
      data[y * width + x] = sample(cx + dx * cos - dy * sin, cy + dx * sin + dy * cos);
    }
  }
  return { width, height, data };
}

/** Reads between points; outside the picture is the nearest edge. */
function sampler({ width, height, data }: Gray) {
  return (x: number, y: number) => {
    x = Math.min(Math.max(x, 0), width - 1.001);
    y = Math.min(Math.max(y, 0), height - 1.001);
    const left = Math.floor(x), top = Math.floor(y), fx = x - left, fy = y - top, at = top * width + left;
    return (data[at] * (1 - fx) + data[at + 1] * fx) * (1 - fy) + (data[at + width] * (1 - fx) + data[at + width + 1] * fx) * fy;
  };
}

/** Joins strokes that follow each other into lines, from left to right. */
function joinStrokes(strokes: Stroke[], unit: number): Stroke[][] {
  const lines: Stroke[][] = [];
  for (const stroke of strokes.toSorted((a, b) => a.x - b.x)) {
    let best: Stroke[] | undefined, least = 0.4 * unit;
    for (const line of lines) {
      const last = line.at(-1)!, before = line.at(-4) ?? line[0];
      const gap = stroke.x - last.x;
      if (gap < 0.3 * unit) continue;
      const slope = line.length > 2 ? Math.max(-0.12, Math.min(0.12, (last.y - before.y) / (last.x - before.x))) : 0;
      // A far stroke says less about where the line runs, so it may stray a little more.
      const off = Math.abs(stroke.y - last.y - slope * Math.min(gap, 3 * unit)) / (1 + gap / (12 * unit));
      if (off < least) { least = off; best = line; }
    }
    if (best) best.push(stroke);
    else lines.push([stroke]);
  }
  return lines;
}

/**
 * The height of a line at any x: straight pieces fitted to the strokes around it. Strokes that stand off the line,
 * such as an ἴσον over an ὀλίγον or an ἀντικένωμα under it, count less with each round.
 */
function run(line: Stroke[], unit: number): (x: number) => number {
  let trust = line.map((s) => s.w * (s.h < 0.24 * unit ? 1 : 0.35));
  const near = (x: number) => {
    let all = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    line.forEach((s, i) => {
      const share = trust[i] * (Math.exp(-(((s.x - x) / (2.2 * unit)) ** 2)) + 0.002);
      all += share; sx += share * (s.x - x); sy += share * s.y; sxx += share * (s.x - x) ** 2; sxy += share * (s.x - x) * s.y;
    });
    const spread = sxx - (sx * sx) / all;
    // Little spread says little about the slope, so it is held back.
    const slope = (sxy - (sx * sy) / all) / (spread + all * unit * unit * 0.6);
    return sy / all - (slope * sx) / all;
  };
  for (const loose of [0.2, 0.1, 0.07, 0.07]) {
    const off = line.map((s) => (s.y - near(s.x)) / (loose * unit));
    trust = line.map((s, i) => s.w * (s.h < 0.24 * unit ? 1 : 0.35) / (1 + off[i] ** 2) ** 1.5);
  }
  const from = line[0].x, to = line.at(-1)!.x, step = unit / 4;
  const heights = Array.from({ length: Math.ceil((to - from) / step) + 2 }, (_, i) => near(from + i * step));
  return (x) => {
    const at = Math.min(Math.max((x - from) / step, 0), heights.length - 1.001), i = Math.floor(at);
    return heights[i] * (1 - at + i) + heights[i + 1] * (at - i);
  };
}

interface Run { line: Stroke[]; at: (x: number) => number }

/** Signs over and under the ὀλίγα can form a line of their own. Neumes never stand this close, so it joins the true one. */
function mergeLines(found: Stroke[][], unit: number): Run[] {
  const lines = found.map((line): Run => ({ line, at: run(line, unit) }));
  const weight = ({ line }: Run) => line.reduce((sum, s) => sum + (s.h < 0.24 * unit ? s.w : 0.2 * s.w), 0);
  for (let again = true; again;) {
    again = false;
    lines.sort((a, b) => weight(b) - weight(a));
    search: for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const off = median(lines[j].line.map((s) => Math.abs(s.y - lines[i].at(s.x))));
        if (off > 0.75 * unit) continue;
        const line = [...lines[i].line, ...lines[j].line].sort((a, b) => a.x - b.x);
        lines.splice(j, 1);
        lines[i] = { line, at: run(line, unit) };
        again = true;
        break search;
      }
    }
  }
  return lines;
}

export function findLines(picture: Gray): Line[] {
  const small = shrink(picture, LONGEST);
  const width = strokeWidth(findShapes(findInk(small, 61), small.width, small.height));
  if (!width) return [];
  const scale = UNIT / width;
  let page = resize(small, Math.round(small.width * scale), Math.round(small.height * scale));

  const strokesOf = (image: Gray) =>
    flatStrokes(findShapes(findInk(image, UNIT), image.width, image.height), 0.6 * UNIT, 1.5 * UNIT);
  let strokes = strokesOf(page);
  if (!strokes.length) return [];
  const tilt = tiltOf(strokes);
  if (Math.abs(tilt) > 0.004) { page = turn(page, tilt); strokes = strokesOf(page); }

  // How dark the ink is against the paper beside it, taken at the strokes.
  const near = (x: number, y: number) => page.data[Math.min(page.height - 1, Math.max(0, Math.round(y))) * page.width + Math.round(x)];
  const darkness = median(strokes.map((s) => 1 - near(s.x, s.y) / Math.max(1, near(s.x, s.y - 1.2 * s.h), near(s.x, s.y + 1.2 * s.h))));
  const found = mergeLines(joinStrokes(strokes, UNIT), UNIT);
  // The last line of a hymn may hold one stroke. So may dirt and headings, but those that stand too close to a
  // true line are words, and in the rest nobody will find a neume.
  const lines = found.filter(({ line: [s, more] }) => more || !found.some((f) => f.line.length > 1 && Math.abs(f.at(s.x) - s.y) < 1.3 * UNIT));
  const sample = sampler(evenLight(page, UNIT / 2, Math.max(0.15, darkness)));
  const cos = 1 / Math.hypot(1, tilt), sin = tilt * cos;
  const cx = page.width / 2, cy = page.height / 2;
  return lines
    .sort((a, b) => median(a.line.map((s) => s.y)) - median(b.line.map((s) => s.y)))
    .map(({ at }): Line => {
      const data = new Uint8Array(page.width * LINE_HEIGHT);
      for (let x = 0; x < page.width; x++) {
        const top = at(x) - BASELINE;
        for (let y = 0; y < LINE_HEIGHT; y++) data[y * page.width + x] = sample(x, top + y);
      }
      return {
        image: { width: page.width, height: LINE_HEIGHT, data },
        place: (x, y) => {
          const dx = x - cx, dy = at(x) - BASELINE + y - cy;
          return [(cx + dx * cos - dy * sin) / page.width, (cy + dx * sin + dy * cos) / page.height];
        },
      };
    });
}
