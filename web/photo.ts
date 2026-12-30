// From a photo to the lines printed on it: the picture is made small and grey here and read off the main thread.
import type { ReadLine } from '../src/reader/index.ts';
import type { Gray } from '../src/reader/image.ts';
import type { SheetLine } from '../src/reader/sheet.ts';
import type { PageReply } from './reader-worker.ts';

/** The reader looks at no more than this. */
const LONGEST = 2600;
/** Points of a line's picture for one ὀλίγον. */
const PRINT = 64;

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

export interface Watcher {
  /** So many lines of all are done, the last of them with this music, if it had any. */
  read: (done: number, all: number, line?: SheetLine) => void;
  /** Nothing more will come: the file is no picture, or the reader broke. */
  failed: (why: 'not a picture' | 'broke') => void;
}

/** Reads one photo. The answer ends it early. */
export function readPhoto(file: Blob, { read, failed }: Watcher): () => void {
  let worker: Worker | undefined, over = false;
  const end = () => {
    over = true;
    worker?.terminate();
  };
  grey(file).then((points) => {
    if (over) return;
    worker = new Worker(new URL('./reader-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: { line, done, all } }: MessageEvent<PageReply>) => {
      if (done === all) end();
      read(done, all, line && keepLine(line));
    };
    worker.onerror = () => { end(); failed('broke'); };
    worker.postMessage(points, [points.data.buffer as ArrayBuffer]);
  }, () => { if (!over) failed('not a picture'); });
  return end;
}

/** The first file chosen; the same one can be chosen again afterwards. */
export function onPhoto(input: HTMLInputElement, use: (file: File) => void) {
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) use(file);
  });
}
