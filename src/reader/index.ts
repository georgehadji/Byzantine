// Reads a picture of a printed page of neumes. In: grey points. Out: neumes with their places in the picture.
import { turnQuarters } from './image.ts';
import type { Gray } from './image.ts';
import { layOut } from './layout.ts';
import type { ReadItem } from './layout.ts';
import { BASELINE, LINE_HEIGHT, findLines, isSideways } from './lines.ts';
import type { Line } from './lines.ts';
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

/** Finds the lines of a photo held in any of the four ways: phones often save a page lying on its side. */
function findUprightLines(picture: Gray): Line[] {
  const page = isSideways(picture) ? turnQuarters(picture, 1) : picture;
  const lines = findLines(page), middle = Math.max(0, (lines.length >> 1) - 1);
  // Upside down the lines are found as well, but the network knows few of the signs in them.
  const known = (image: Gray) => findSigns(image, 0.6).reduce((sum, { sure }) => sum + sure, 0);
  let upright = 0, turned = 0;
  for (const { image } of lines.slice(middle, middle + 3)) {
    const { width, height, data } = turnQuarters(image, 2), raise = 2 * BASELINE - LINE_HEIGHT;
    upright += known(image);
    // Turned over, the ὀλίγα stand lower than where the network looks for them.
    turned += known({ width, height, data: data.map((_, i) => data[i - raise * width] ?? 255) });
  }
  return turned > upright ? findLines(turnQuarters(page, 2)) : lines;
}

/** One line at a time, so whoever asks can show how far it is. The first answer has the number of lines and no line yet. */
export function* readPage(picture: Gray): Generator<{ line?: ReadLine; done: number; all: number }> {
  const lines = findUprightLines(picture);
  yield { done: 0, all: lines.length };
  for (const [i, { image }] of lines.entries()) {
    const items = layOut(findSigns(image));
    yield { ...(isMusic(items) ? { line: { image, items } } : {}), done: i + 1, all: lines.length };
  }
}
