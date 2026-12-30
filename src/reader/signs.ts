// Finds the single signs in the picture of a line: what each is, where it stands and how sure that is.
import type { Gray } from './image.ts';
import { BASELINE, UNIT } from './lines.ts';
import { STRIDE, look, unpack } from './network.ts';
import { WEIGHTS } from './weights.ts';

/** One sign as printed. Places are in widths of an ὀλίγον: x from the left, y down from the height of the ὀλίγα. */
export interface Sign {
  name: string;
  x: number;
  y: number;
  /** 0 to 1. */
  sure: number;
  /** What else it could be. */
  or?: string;
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

let layers: ReturnType<typeof unpack> | undefined;

/** Signs less sure than `least` are not reported at all. */
export function findSigns(line: Gray, least = 0.3): Sign[] {
  layers ??= unpack(WEIGHTS);
  const { classes } = WEIGHTS;
  const { width, height, data } = look(line, layers);
  const area = width * height, limit = Math.log(least / (1 - least));
  const found: Sign[] = [];
  for (let c = 0; c < classes.length; c++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = y * width + x, v = data[c * area + at];
        if (v < limit || !isPeak(data, c * area, x, y, width, height)) continue;
        found.push({
          name: classes[c],
          x: ((x + 0.5 + data[classes.length * area + at]) * STRIDE) / UNIT,
          y: ((y + 0.5 + data[(classes.length + 1) * area + at]) * STRIDE - BASELINE) / UNIT,
          sure: sigmoid(v),
        });
      }
    }
  }
  // Two names for the same ink: the surer one stays and remembers the other.
  const kept: Sign[] = [];
  for (const sign of found.sort((a, b) => b.sure - a.sure)) {
    const same = kept.find((k) => Math.hypot(k.x - sign.x, 2 * (k.y - sign.y)) < (k.name === sign.name ? (WIDE.includes(sign.name) ? 0.55 : 0.18) : 0.1) && !nested(k, sign));
    if (!same) kept.push(sign);
    else if (same.name !== sign.name) same.or ??= sign.name;
  }
  return kept.sort((a, b) => a.x - b.x);
}

/** The middle of a long sign is hard to place, so the same sign may be seen twice along it. */
const WIDE = ['ison', 'oligon', 'petasti', 'psifiston', 'antikenoma', 'elafron'];

/** An ἀπόστροφος inside an ἐλαφρόν, or a dot inside an ἀντικένωμα, share a middle and are both there. */
const NESTED = [['elafron', 'apostrophos'], ['antikenoma', 'dot'], ['psifiston', 'kentima'], ['psifiston', 'kentimata']];
const nested = (a: Sign, b: Sign) => NESTED.some((pair) => pair.includes(a.name) && pair.includes(b.name) && a.name !== b.name);

function isPeak(data: Float32Array, from: number, x: number, y: number, width: number, height: number) {
  const v = data[from + y * width + x];
  for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
    for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
      const other = data[from + ny * width + nx];
      if (other > v || (other === v && (ny < y || (ny === y && nx < x)))) return false;
    }
  }
  return true;
}
