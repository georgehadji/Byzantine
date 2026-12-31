// Every melody that can be opened: those of the app, its formulas, the exercises, and the sheets read from photos.
// The rest of the app asks here and does not know where a melody comes from.
import { apichimaFor } from '../src/apichima.ts';
import { exercises } from '../src/exercises.ts';
import type { Drill } from '../src/exercises.ts';
import { parseFormulas } from '../src/formulas.ts';
import type { Formula } from '../src/formulas.ts';
import type { Label } from '../src/label.ts';
import { parseScore } from '../src/neumes.ts';
import type { Apichima, Genre, Score, Size } from '../src/neumes.ts';
import type { Style } from '../src/notes.ts';
import { review } from '../src/reader/sheet.ts';
import type { Sheet } from '../src/reader/sheet.ts';
import { allSheets, deleteSheet, saveSheet } from './sheets.ts';

/** Where the exercises stand among the ἦχοι, which are 1 to 8. */
export const PRACTICE = 9;

/** What web/build.ts writes about each file of scores/, so that it can be listed without being opened. */
export interface ScoreEntry { file: string; title: Label; mode: number; style: Style; genre?: Genre; practice?: true; apichima?: Apichima }

/** Exercises come from the engine, melodies from files or from photos. A formula has no title; it is known by its notes. */
export interface Entry extends Omit<ScoreEntry, 'title'> { title?: Label; formula?: Formula; score?: Score; of?: string; kind?: 'scale' | 'chroa'; drill?: Drill; sheet?: Sheet }

const load = async (path: string) => {
  const answer = await fetch(new URL(`../scores/${path}`, import.meta.url));
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer;
};
/** A score that was read from a photo stands with the others of its ἦχος. */
const entryOf = (sheet: Sheet): Entry => ({ file: `sheet:${sheet.id}`, title: { el: sheet.title, en: sheet.title }, mode: sheet.mode, style: sheet.style, sheet });

const formulasOf = (tables: string) => parseFormulas(tables).map((formula): Entry => {
  const { score, table } = formula, { mode, style } = score;
  return { file: `formula:${mode}:${table}:${formula.number}`, mode, style, score, formula };
});

const known: Entry[] = [
  ...await (await load('index.json')).json() as ScoreEntry[],
  ...exercises().map(({ id, ...exercise }): Entry => ({ ...exercise, file: id, mode: PRACTICE, style: exercise.score.style })),
  ...(await (await load('formulas.json')).json() as string[]).flatMap(formulasOf),
  ...(await allSheets()).filter(({ lines }) => lines.length).map(entryOf),
];
export const entries = (): readonly Entry[] => known;
export const first = () => known.find(({ apichima, formula }) => !apichima && !formula)!;
export const find = (file: string) => known.find((entry) => entry.file === file);
export const sheetCount = () => known.filter(({ sheet }) => sheet).length;
export const drillsOf = ({ of }: Entry) => known.filter((entry) => entry.drill && entry.of === of);
/** The scale itself, for one of its drills. */
export const plainOf = ({ of, file }: Entry) => find(of ?? file)!;

export const ofSheet = ({ id }: Sheet) => find(`sheet:${id}`);

/** Puts a sheet among the melodies, in place of what it was before. Fails if the phone has no room to keep it. */
export async function keepSheet(sheet: Sheet) {
  const entry = entryOf(sheet), old = known.findIndex(({ file }) => file === entry.file);
  if (old < 0) known.push(entry);
  else known[old] = entry;
  await saveSheet(sheet);
}
export async function removeSheet(sheet: Sheet) {
  const old = known.findIndex(({ file }) => file === entryOf(sheet).file);
  if (old >= 0) known.splice(old, 1);
  await deleteSheet(sheet.id);
}

export async function scoreOf(entry: Entry): Promise<Score> {
  if (entry.sheet) return review(entry.sheet).score;
  return entry.score ??= parseScore(await (await load(entry.file)).text());
}

/** The ἀπήχημα that comes before this melody, if one does. */
export async function apichimaBefore(entry: Entry, size: Size): Promise<{ score: Score; asWritten: boolean } | undefined> {
  if (entry.apichima || entry.practice || entry.formula || entry.mode === PRACTICE) return undefined;
  const found = apichimaFor(entry, size, known);
  return found && { score: await scoreOf(found.chosen), asWritten: found.asWritten };
}
