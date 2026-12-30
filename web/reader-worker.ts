// Reads a photo off the main thread and sends each line as soon as it is read.
import { readPage } from '../src/reader/index.ts';
import type { ReadLine } from '../src/reader/index.ts';
import type { Gray } from '../src/reader/image.ts';

export interface PageReply { line?: ReadLine; done: number; all: number }

self.onmessage = ({ data }: MessageEvent<Gray>) => {
  for (const step of readPage(data)) self.postMessage(step satisfies PageReply);
};
