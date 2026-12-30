// Runs the small network that sees the signs. It only multiplies; what it learned is in weights.ts.
import type { Gray } from './image.ts';

/** Numbers for one layer. `depth` layers look at each channel alone. */
interface Layer { from: number; to: number; size: 1 | 3; step: 1 | 2; spread: number; depth: boolean; weights: Float32Array; bias: Float32Array }
interface Grid { width: number; height: number; channels: number; data: Float32Array }

/** How the weights are kept: whole numbers from -127 to 127, with one scale for each output channel. */
export interface Weights {
  classes: readonly string[];
  layers: readonly { from: number; to: number; size: 1 | 3; step: 1 | 2; spread: number; depth: boolean }[];
  /** For each layer: its scales, its biases, both as 32-bit floats, then its weights as bytes. */
  data: string;
}

/** One output point stands for this many points of the picture. */
export const STRIDE = 4;

/** Every place the reader may run in has it. */
declare function atob(text: string): string;

export function unpack({ layers, data }: Weights): Layer[] {
  const text = atob(data), bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  let at = 0;
  const floats = (n: number) => Float32Array.from({ length: n }, () => view.getFloat32((at += 4) - 4, true));
  const unpacked = layers.map((layer) => {
    const scales = floats(layer.to), bias = floats(layer.to);
    const each = (layer.depth ? 1 : layer.from) * layer.size ** 2;
    const weights = new Float32Array(each * layer.to);
    for (let i = 0; i < weights.length; i++) weights[i] = view.getInt8(at++) * scales[Math.floor(i / each)];
    return { ...layer, weights, bias };
  });
  if (at !== bytes.length) throw new Error('The weights do not fit their layers');
  return unpacked;
}

function run(input: Grid, layer: Layer, cut = true): Grid {
  const { from, to, step, weights, bias } = layer;
  if (input.channels !== from) throw new Error(`A layer for ${from} channels was given ${input.channels}`);
  const width = Math.ceil(input.width / step), height = Math.ceil(input.height / step);
  const data = new Float32Array(width * height * to);
  const area = width * height, source = input.data, wide = input.width, all = input.width * input.height;
  if (layer.size === 1) {
    for (let o = 0; o < to; o++) {
      const out = o * area;
      data.fill(bias[o], out, out + area);
      for (let c = 0; c < from; c += 4) { // four channels at once: far fewer trips through memory
        const w = o * from + c;
        const w0 = weights[w], w1 = c + 1 < from ? weights[w + 1] : 0, w2 = c + 2 < from ? weights[w + 2] : 0, w3 = c + 3 < from ? weights[w + 3] : 0;
        const s0 = c * all, s1 = Math.min(c + 1, from - 1) * all, s2 = Math.min(c + 2, from - 1) * all, s3 = Math.min(c + 3, from - 1) * all;
        for (let i = 0; i < area; i++) data[out + i] += w0 * source[s0 + i] + w1 * source[s1 + i] + w2 * source[s2 + i] + w3 * source[s3 + i];
      }
    }
  } else {
    const { spread } = layer;
    for (let o = 0; o < to; o++) {
      const out = o * area;
      data.fill(bias[o], out, out + area);
      for (let c = layer.depth ? o : 0; c < (layer.depth ? o + 1 : from); c++) {
        const kernel = layer.depth ? o * 9 : (o * from + c) * 9;
        for (let k = 0; k < 9; k++) {
          const weight = weights[kernel + k], dy = (Math.floor(k / 3) - 1) * spread, dx = ((k % 3) - 1) * spread;
          const first = Math.max(0, Math.ceil(-dx / step)), end = Math.min(width, Math.floor((wide - 1 - dx) / step) + 1);
          for (let y = 0; y < height; y++) {
            const sy = y * step + dy;
            if (sy < 0 || sy >= input.height) continue;
            const row = out + y * width, at = c * all + sy * wide + dx;
            for (let x = first; x < end; x++) data[row + x] += weight * source[at + x * step];
          }
        }
      }
    }
  }
  if (cut) for (let i = 0; i < data.length; i++) if (data[i] < 0) data[i] = 0;
  return { width, height, channels: to, data };
}

/** Every point twice, in both directions, added to `onto`. */
function addDoubled(small: Grid, onto: Grid) {
  for (let c = 0; c < onto.channels; c++) {
    for (let y = 0; y < onto.height; y++) {
      const from = (c * small.height + (y >> 1)) * small.width, to = (c * onto.height + y) * onto.width;
      for (let x = 0; x < onto.width; x++) onto.data[to + x] += small.data[from + (x >> 1)];
    }
  }
}

/** Gives, for each class and point, how sure the network is before `sigmoid`, then two channels of fine position. */
export function look(image: Gray, layers: Layer[]): Grid {
  // The network halves three times, so the width is filled up with white to a multiple of eight.
  const width = Math.ceil(image.width / 8) * 8, height = Math.ceil(image.height / 8) * 8;
  let grid: Grid = { width, height, channels: 1, data: new Float32Array(width * height) };
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) grid.data[y * width + x] = 1 - image.data[y * image.width + x] / 255;
  }
  const next = layers.values();
  const go = (count: number, input: Grid) => {
    for (let i = 0; i < count; i++) input = run(input, next.next().value!);
    return input;
  };
  grid = go(6, grid); // down to a quarter, then two pairs of (each channel alone, all channels together)
  const small = go(8, grid); // an eighth, looking further and further around
  const wide = run(small, next.next().value!, false);
  addDoubled(wide, grid);
  grid = go(2, grid);
  return run(grid, next.next().value!, false);
}
