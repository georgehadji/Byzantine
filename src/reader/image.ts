// Turns a picture of a page into ink and separate shapes. Knows nothing about music.

/** A grey picture, 0 black to 255 white, row by row. */
export interface Gray { width: number; height: number; data: Uint8Array }

/** One connected piece of ink. `mask` holds its box row by row, 1 for ink. */
export interface Shape { x: number; y: number; w: number; h: number; area: number; mask: Uint8Array }

/** Shrinks by averaging, so thin strokes fade instead of breaking. Never enlarges. */
export function shrink(image: Gray, longest: number): Gray {
  const scale = Math.max(image.width, image.height) / longest;
  return scale <= 1 ? image : resize(image, Math.round(image.width / scale), Math.round(image.height / scale));
}

/** Turns the picture by quarters, against the clock. */
export function turnQuarters({ width, height, data }: Gray, quarters: 1 | 2): Gray {
  const out = new Uint8Array(data.length);
  if (quarters === 2) return { width, height, data: out.map((_, i) => data[data.length - 1 - i]) };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) out[(width - 1 - x) * height + y] = data[y * width + x];
  }
  return { width: height, height: width, data: out };
}

/** Area average when smaller, blended neighbours when larger. */
export function resize(image: Gray, width: number, height: number): Gray {
  // One axis after the other gives the same result as both at once.
  const across = weights(image.width, width), down = weights(image.height, height);
  const rows = new Float32Array(width * image.height);
  for (let y = 0; y < image.height; y++) {
    const from = y * image.width;
    for (let x = 0; x < width; x++) {
      let sum = 0;
      const { start, share } = across[x];
      for (let i = 0; i < share.length; i++) sum += image.data[from + start + i] * share[i];
      rows[y * width + x] = sum;
    }
  }
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const { start, share } = down[y];
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let i = 0; i < share.length; i++) sum += rows[(start + i) * width + x] * share[i];
      data[y * width + x] = Math.round(sum);
    }
  }
  return { width, height, data };
}

function weights(from: number, to: number) {
  const scale = from / to, reach = Math.max(scale, 1);
  return Array.from({ length: to }, (_, i) => {
    const middle = (i + 0.5) * scale;
    const start = Math.max(0, Math.floor(middle - reach / 2)), end = Math.min(from, Math.ceil(middle + reach / 2));
    const share = Array.from({ length: Math.max(1, end - start) }, (_, k) =>
      Math.max(1e-6, Math.min(start + k + 1, middle + reach / 2) - Math.max(start + k, middle - reach / 2)));
    const sum = share.reduce((a, b) => a + b);
    return { start: Math.min(start, from - 1), share: share.map((s) => s / sum) };
  });
}

/**
 * Finds the ink by comparing each point with the paper around it, so a shadow or a yellow page does not
 * count (Sauvola and Pietikäinen, 2000). `reach` is the side of the square looked at.
 */
export function findInk(image: Gray, reach: number, sensitivity = 0.2): Uint8Array {
  const { width, height, data } = image;
  const sums = new Float64Array((width + 1) * (height + 1)), squares = new Float64Array(sums.length);
  for (let y = 0; y < height; y++) {
    let sum = 0, square = 0;
    for (let x = 0; x < width; x++) {
      const v = data[y * width + x];
      sum += v;
      square += v * v;
      const at = (y + 1) * (width + 1) + x + 1;
      sums[at] = sums[at - width - 1] + sum;
      squares[at] = squares[at - width - 1] + square;
    }
  }
  const half = reach >> 1;
  const ink = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - half) * (width + 1), bottom = Math.min(height, y + half + 1) * (width + 1);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - half), right = Math.min(width, x + half + 1);
      const count = ((bottom - top) / (width + 1)) * (right - left);
      const mean = (sums[bottom + right] - sums[bottom + left] - sums[top + right] + sums[top + left]) / count;
      const square = (squares[bottom + right] - squares[bottom + left] - squares[top + right] + squares[top + left]) / count;
      const spread = Math.sqrt(Math.max(0, square - mean * mean));
      if (data[y * width + x] < mean * (1 + sensitivity * (spread / 128 - 1))) ink[y * width + x] = 1;
    }
  }
  return ink;
}

/**
 * Makes the light even: paper becomes white and ink as dark as `darkness` (0 to 1 of the paper) becomes black.
 * The paper is the bright part of each square tile and of its neighbours.
 */
export function evenLight(image: Gray, tile: number, darkness: number): Gray {
  const { width, height, data } = image;
  const across = Math.ceil(width / tile), down = Math.ceil(height / tile);
  const bright = new Float32Array(across * down);
  const counts = new Uint32Array(256);
  for (let ty = 0; ty < down; ty++) {
    for (let tx = 0; tx < across; tx++) {
      counts.fill(0);
      let all = 0;
      for (let y = ty * tile; y < Math.min(height, (ty + 1) * tile); y += 2) {
        for (let x = tx * tile; x < Math.min(width, (tx + 1) * tile); x += 2) { counts[data[y * width + x]]++; all++; }
      }
      let v = 255;
      for (let above = 0; v > 1 && (above += counts[v]) < all * 0.2;) v--;
      bright[ty * across + tx] = v;
    }
  }
  const paper = bright.map((_, i) => {
    const ty = Math.floor(i / across), tx = i % across;
    let most = 1;
    for (let y = Math.max(0, ty - 1); y <= Math.min(down - 1, ty + 1); y++) {
      for (let x = Math.max(0, tx - 1); x <= Math.min(across - 1, tx + 1); x++) most = Math.max(most, bright[y * across + x]);
    }
    return most;
  });
  const at = (v: number, most: number) => Math.min(Math.max(v / tile - 0.5, 0), most - 1);
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const v = at(y, down), top = Math.min(Math.floor(v), Math.max(0, down - 2)), fy = v - top;
    const next = down > 1 ? across : 0;
    for (let x = 0; x < width; x++) {
      const u = at(x, across), left = Math.min(Math.floor(u), Math.max(0, across - 2)), fx = u - left;
      const i = top * across + left, step = across > 1 ? 1 : 0;
      const white = (paper[i] * (1 - fx) + paper[i + step] * fx) * (1 - fy) + (paper[i + next] * (1 - fx) + paper[i + next + step] * fx) * fy;
      const dark = (1 - data[y * width + x] / white) / darkness;
      out[y * width + x] = Math.round(255 * (1 - Math.min(1, Math.max(0, dark))));
    }
  }
  return { width, height, data: out };
}

/** Joins touching ink, diagonals included, into shapes. */
export function findShapes(ink: Uint8Array, width: number, height: number): Shape[] {
  const starts: number[] = [], ends: number[] = [], rows: number[] = [], parent: number[] = [];
  const root = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  let above = 0;
  for (let y = 0; y < height; y++) {
    const aboveEnd = starts.length;
    let candidate = above;
    for (let x = 0; x < width; x++) {
      if (!ink[y * width + x]) continue;
      const start = x;
      while (x < width && ink[y * width + x]) x++;
      const run = starts.length;
      starts.push(start); ends.push(x); rows.push(y); parent.push(run);
      while (candidate < aboveEnd && ends[candidate] < start) candidate++;
      for (let i = candidate; i < aboveEnd && starts[i] <= x; i++) parent[root(run)] = root(i);
    }
    above = aboveEnd;
  }
  const shapes = new Map<number, Shape>();
  for (let i = 0; i < starts.length; i++) {
    const at = root(i), s = shapes.get(at);
    if (!s) { shapes.set(at, { x: starts[i], y: rows[i], w: ends[i], h: rows[i] + 1, area: ends[i] - starts[i], mask: new Uint8Array(0) }); continue; }
    s.x = Math.min(s.x, starts[i]);
    s.w = Math.max(s.w, ends[i]); // the right and lower edges until all runs are known
    s.h = Math.max(s.h, rows[i] + 1);
    s.area += ends[i] - starts[i];
  }
  for (const s of shapes.values()) { s.w -= s.x; s.h -= s.y; s.mask = new Uint8Array(s.w * s.h); }
  for (let i = 0; i < starts.length; i++) {
    const s = shapes.get(root(i))!, from = (rows[i] - s.y) * s.w - s.x;
    s.mask.fill(1, from + starts[i], from + ends[i]);
  }
  return [...shapes.values()];
}
