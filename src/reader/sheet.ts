// A sheet: the lines read from photos, and every way to correct them. `edit` makes the next state out of the last one
// and changes nothing itself; `review` says what is sung and what the user should look at.
import type { Score } from '../neumes.ts';
import { DIVISIONS, LENGTHS, moriaOf, parseNeumes } from '../neumes.ts';
import type { Style } from '../notes.ts';
import type { MartyriaCell, NeumeCell } from '../page.ts';
import { DEFAULT_THEORY, THEORIES } from '../theories/index.ts';
import type { TheoryName } from '../theories/index.ts';
import type { Theory } from '../theory.ts';
import type { ReadItem } from './layout.ts';
import { DRONE_SIGNS, PHTHORA_SIGNS, PHTHORES, writeScore } from './score.ts';

export interface SheetLine {
  /** The printed line as a picture, to compare with. */
  print: string;
  /** Where the picture starts and how wide it is, in widths of an ὀλίγον. */
  left: number;
  wide: number;
  items: ReadItem[];
  /** Left out of the melody: a heading, or another hymn on the same page. */
  off?: boolean;
}
export interface Sheet { id: string; title: string; mode: number; style: Style; lines: SheetLine[] }

/** The form in which sheets are kept. Whoever changes `Sheet`, `SheetLine` or `ReadItem` adds a step to `UPGRADES`. */
export type KeptSheet = Sheet & { version: number };
/** Step n makes version n + 2 out of version n + 1. Sheets of the first releases carry no number and are version 1. */
const UPGRADES: ((old: any) => object)[] = [];
export const SHEET_VERSION = UPGRADES.length + 1;
export const keepable = (sheet: Sheet): KeptSheet => ({ ...sheet, version: SHEET_VERSION });
/** A sheet of a later version than this app knows is not opened. */
export function restore(kept: { version?: number }): Sheet | undefined {
  const { version = 1, ...sheet } = kept;
  return version > SHEET_VERSION ? undefined : UPGRADES.slice(version - 1).reduce((old: object, upgrade) => upgrade(old), sheet) as Sheet;
}

/** The signs a neume can be given. */
export const SIGNS = [
  'klasma', 'apli', 'dipli', 'tripli', 'gorgon', 'gorgon-dot-left', 'gorgon-dot-right', 'digorgon', 'trigorgon', 'argon',
  'vareia', 'psifiston', 'antikenoma', 'omalon', 'eteron', 'diesis2', 'diesis4', 'diesis6', 'yfesi2', 'yfesi4', 'yfesi6', 'yfesi-geniki',
  ...PHTHORA_SIGNS, ...DRONE_SIGNS,
];
/** Of each of these kinds a neume can have only one sign. */
const ONE_OF: ((sign: string) => boolean)[] = [
  (sign) => LENGTHS.includes(sign), (sign) => DIVISIONS.includes(sign), (sign) => sign === 'yfesi-geniki' || moriaOf(sign) !== undefined,
  (sign) => PHTHORA_SIGNS.includes(sign), (sign) => DRONE_SIGNS.includes(sign),
];

/** One item, by its line and its place there. */
export interface Spot { line: number; index: number }
/** The sheet and the item being looked at. */
export interface Desk { sheet: Sheet; at?: Spot }
export type Edit =
  | { do: 'look'; at?: Spot }
  | { do: 'describe'; as: Partial<Pick<Sheet, 'title' | 'mode' | 'style'>> }
  | { do: 'add line'; line: SheetLine }
  /** Leaves a line out of the melody, or puts it back. */
  | { do: 'turn line'; line: number }
  // The rest act on the item being looked at. What the user says is sure.
  | { do: 'correct'; as: Partial<Pick<ReadItem, 'kind' | 'name' | 'signs'>> }
  | { do: 'turn sign'; sign: string }
  | { do: 'insert' }
  | { do: 'erase' };

export function edit(desk: Desk, change: Edit): Desk {
  const { sheet, at } = desk;
  const withLine = (index: number, to: Partial<SheetLine>): Sheet => ({ ...sheet, lines: sheet.lines.map((line, i) => (i === index ? { ...line, ...to } : line)) });
  switch (change.do) {
    case 'look': return { sheet, at: change.at };
    case 'describe': return { at, sheet: { ...sheet, ...change.as } };
    case 'add line': return { at, sheet: { ...sheet, lines: [...sheet.lines, change.line] } };
    case 'turn line': return { at, sheet: withLine(change.line, { off: !sheet.lines[change.line].off }) };
  }
  if (!at) return desk;
  const line = sheet.lines[at.line], { items } = line, item = items[at.index];
  const corrected = (as: Partial<ReadItem>): Desk => {
    const { loose: _, ...rest } = item;
    return { at, sheet: withLine(at.line, { items: items.with(at.index, { ...rest, ...as, sure: 1 }) }) };
  };
  switch (change.do) {
    case 'correct': return corrected(change.as);
    case 'turn sign': {
      const { sign } = change, isRival = ONE_OF.find((kind) => kind(sign)) ?? (() => false);
      return corrected({ signs: item.signs.includes(sign) ? item.signs.filter((s) => s !== sign) : [...item.signs.filter((s) => !isRival(s)), sign] });
    }
    case 'insert': {
      const from = item.to, to = items[at.index + 1]?.from ?? from + 0.6;
      const middle = Math.min((from + to) / 2, line.left + line.wide - 0.25), half = Math.max(0.2, Math.min(0.5, (to - from) / 2));
      const added: ReadItem = { kind: 'neume', name: 'ison', signs: [], from: middle - half, to: middle + half, sure: 1 };
      return { at: { line: at.line, index: at.index + 1 }, sheet: withLine(at.line, { items: items.toSpliced(at.index + 1, 0, added) }) };
    }
    case 'erase': {
      const left = items.toSpliced(at.index, 1);
      return { at: left.length ? { line: at.line, index: Math.min(at.index, left.length - 1) } : undefined, sheet: withLine(at.line, { items: left }) };
    }
  }
}

/** Beats per minute, as in the melodies of scores/. */
const TEMPO: Record<Style, number> = { heirmologic: 168, sticheraric: 108, papadic: 92 };
/** Below this the user is asked to look. */
const SURE = 0.6;

/** What the user should know about an item. */
export interface Verdict {
  /** Whether the melody up to its μαρτυρία fits. Undefined after the last one, and in a line that is left out. */
  fits?: boolean;
  /** The note the melody has reached with it. */
  reached?: string;
  /** Something was left out because it cannot be sung as read. */
  cut: boolean;
  /** The reader is not sure of it. */
  doubt: boolean;
}
export interface Review {
  score: Score;
  /** For each line of the sheet, its items. */
  verdicts: Verdict[][];
}

export function review({ title, mode, style, lines }: Sheet, school: TheoryName = DEFAULT_THEORY): Review {
  const sung = lines.filter((line) => !line.off);
  const read = writeScore(sung.map((line) => line.items), THEORIES[school].modes[mode][style].base);
  return {
    score: { title, mode, style, tempo: TEMPO[style], start: read.start, ...parseNeumes(read.body) },
    verdicts: lines.map((line) => {
      const row = sung.indexOf(line);
      return line.items.map((item, i): Verdict => {
        if (row < 0) return { cut: false, doubt: false };
        const cut = read.cut[row][i];
        return { fits: read.fits[row][i], reached: read.reached[row][i], cut, doubt: item.sure < SURE || cut || !!item.loose };
      });
    }),
  };
}

export const spotsOf = ({ lines }: Sheet): Spot[] => lines.flatMap(({ items }, line) => items.map((_, index) => ({ line, index })));

/** The spots worth a look: what the reader doubts, and each μαρτυρία the melody does not arrive at. */
export function toCheck({ lines }: Sheet, { verdicts }: Pick<Review, 'verdicts'>): { doubts: Spot[]; misfits: Spot[] } {
  const spots = spotsOf({ lines } as Sheet);
  return {
    doubts: spots.filter(({ line, index }) => verdicts[line][index].doubt),
    misfits: spots.filter(({ line, index }) => verdicts[line][index].fits === false && lines[line].items[index].kind === 'martyria'),
  };
}

const order = (a: Spot, b: Spot) => a.line - b.line || a.index - b.index;
/** The nearest of these spots after or before this one, and round again from the other end. */
export function nextSpot(among: Spot[], at: Spot | undefined, way: 1 | -1): Spot | undefined {
  const spots = among.toSorted(order);
  const next = way > 0 ? spots.find((spot) => !at || order(spot, at) > 0) : spots.findLast((spot) => at && order(spot, at) < 0);
  return next ?? spots.at(way > 0 ? 0 : -1);
}

/** An item as it would stand on a page. */
export function cellOf({ kind, name, signs }: Pick<ReadItem, 'kind' | 'name' | 'signs'>, { mode, style }: Pick<Sheet, 'mode' | 'style'>, school: TheoryName = DEFAULT_THEORY):
  Pick<MartyriaCell, 'kind' | 'note' | 'family'> | Pick<NeumeCell, 'kind' | 'name' | 'signs' | 'phthora'> {
  const { scales, modes }: Theory = THEORIES[school];
  if (kind === 'martyria') return { kind, note: name, family: scales[modes[mode][style].scale].signs };
  const sign = signs.find((s) => PHTHORA_SIGNS.includes(s)), named = sign && Object.hasOwn(PHTHORES, sign) ? PHTHORES[sign] : undefined;
  const phthora = named ? { family: scales[named.scale].signs, note: sign === 'ph-ni2' ? "ni'" : named.notes[0] } : sign ? { chroa: sign } : undefined;
  return { kind, name, signs: signs.filter((s) => s !== sign), phthora };
}
