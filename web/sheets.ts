// The scores read from photos, kept on the phone. They leave it only if the user sends them.
import { THEORIES } from '../src/theories/index.ts';
import { parseNeumes } from '../src/neumes.ts';
import type { Score } from '../src/neumes.ts';
import type { Style } from '../src/notes.ts';
import type { ReadItem } from '../src/reader/layout.ts';
import { writeScore } from '../src/reader/score.ts';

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

/** Beats per minute, as in the melodies of scores/. */
const TEMPO: Record<Style, number> = { heirmologic: 168, sticheraric: 108, papadic: 92 };

/** What is sung, and what the user should look at. */
export function readSheet({ title, mode, style, lines }: Sheet) {
  const sung = lines.filter((line) => !line.off);
  const read = writeScore(sung.map((line) => line.items), THEORIES.committee.modes[mode][style].base);
  const score: Score = { title, mode, style, tempo: TEMPO[style], start: read.start, ...parseNeumes(read.body) };
  return { score, sung, ...read };
}

const db = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('byzantine', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('sheets', { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function store<T>(mode: IDBTransactionMode, ask: (sheets: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const request = ask((await db).transaction('sheets', mode).objectStore('sheets'));
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
/** Without a store the melodies of the app still work. */
export const allSheets = () => store<Sheet[]>('readonly', (sheets) => sheets.getAll()).catch((): Sheet[] => []);
export const keepSheet = (sheet: Sheet) => store('readwrite', (sheets) => sheets.put(sheet));
export const dropSheet = (id: string) => store('readwrite', (sheets) => sheets.delete(id));
