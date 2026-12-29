// Reads a picture of a printed page of neumes. In: grey points. Out: neumes with their places in the picture.
import type { Gray } from './image.ts';
import { layOut } from './layout.ts';
import type { ReadItem } from './layout.ts';
import { findLines } from './lines.ts';
import { findSigns } from './signs.ts';

export interface ReadLine {
  /** The printed line, level and black on white, to compare with. */
  image: Gray;
  items: ReadItem[];
}

/** Dirt, headings and words give few signs, and unsure ones. The last line of a hymn may hold one sure neume. */
const isMusic = (items: ReadItem[]) => {
  const neumes = items.filter((item) => item.kind === 'neume');
  return neumes.length > 0 && neumes.reduce((sum, { sure }) => sum + sure, 0) / neumes.length > (neumes.length < 4 ? 0.75 : 0.5);
};

/** One line at a time, so whoever asks can show how far it is. The first answer has the number of lines and no line yet. */
export function* readPage(picture: Gray): Generator<{ line?: ReadLine; done: number; all: number }> {
  const lines = findLines(picture);
  yield { done: 0, all: lines.length };
  for (const [i, { image }] of lines.entries()) {
    const items = layOut(findSigns(image));
    yield { ...(isMusic(items) ? { line: { image, items } } : {}), done: i + 1, all: lines.length };
  }
}
