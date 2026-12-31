// Reads a score written as neume names and works out its steps and rhythm.
// Interval values: Committee §14-19 and its table of compound signs (p. 37). Rhythm: §20-27.
import type { Label } from './label.ts';
import { STYLES, parseNote } from './notes.ts';
import type { Style } from './notes.ts';

/** Ticks per beat: divisible by 2, 3 and 4, so every γοργόν division is exact. */
export const BEAT = 12;

interface Group {
  moves: number[];
  /** The note a γοργόν on this group belongs to; missing where the sources give no rule. */
  gorgon?: number;
  /** The note that lengthening signs belong to; missing where they are not allowed. */
  length?: number;
  /** The note that a δίεσις is meant for: it stands below, by the lower one. Absent, the last. */
  sharp?: number;
  /** A sign that carries a γοργόν without one being written. */
  impliedGorgon?: true;
}

const single = (move: number): Group => ({ moves: [move], gorgon: 0, length: 0 });
/** Κεντήματα above: the main sign sounds first, κεντήματα second. */
const thenKentimata = (move: number): Group => ({ moves: [move, 1], gorgon: 1, length: 0 });

export const GROUPS: Record<string, Group> = {
  ison: single(0),
  oligon: single(1),
  petasti: single(1),
  kentimata: { moves: [1], gorgon: 0 }, // §21: takes neither απλή nor κλάσμα
  apostrophos: single(-1),
  elafron: single(-2),
  chamili: single(-4),
  yporroi: { moves: [-1, -1], gorgon: 0, length: 1 },
  'synecheia-elafron': { moves: [-1, -1], gorgon: 0, length: 1, impliedGorgon: true },
  // Two ἀπόστροφοι joined, one over the other; see docs/hymns.md. The signs stand at the lower one, which is the second.
  'apostrophos-syndesmos': { moves: [-1, -1], gorgon: 1, length: 1 },
  'elafron-apostrophos': single(-3),
  'chamili-apostrophos': single(-5),
  'chamili-elafron': single(-6),
  'chamili-elafron-apostrophos': single(-7),
  'chamili-chamili': single(-8),
  // On a πεταστή the ὀλίγον adds its step; the ἴσον and the descending signs keep their own value.
  'petasti-ison': single(0),
  'petasti-oligon': single(2),
  'petasti-apostrophos': single(-1),
  'petasti-elafron': single(-2),
  'petasti-elafron-apostrophos': single(-3),
  'ison-kentimata': thenKentimata(0),
  'oligon-kentimata': thenKentimata(1),
  'apostrophos-kentimata': { ...thenKentimata(-1), sharp: 0 },
  'elafron-kentimata': thenKentimata(-2),
  'elafron-apostrophos-kentimata': thenKentimata(-3),
  'synecheia-elafron-kentimata': { moves: [-1, -1, 1], gorgon: 2, length: 1 },
  'kentimata-oligon': { moves: [1, 1], gorgon: 0, length: 1, sharp: 0 }, // κεντήματα below the ολίγον sound first
  'yporroi-kentimata': { moves: [-1, -1, 1] },
};
// The ascending leaps have the same value on an ολίγον and on a πεταστή (§19).
const LEAPS: [string, number][] = [
  ['kentima', 2], ['kentima-above', 3], ['ypsili-right', 4], ['ypsili-left', 5],
  ['kentima-ypsili-right', 6], ['kentima-ypsili-above', 7], ['ypsili-ypsili', 8],
];
for (const [name, move] of LEAPS) {
  GROUPS[`oligon-${name}`] = single(move);
  GROUPS[`petasti-${name}`] = single(move);
}
for (const [name, move] of LEAPS.filter(([, m]) => [2, 4, 5, 6].includes(m))) {
  GROUPS[`oligon-${name}-kentimata`] = thenKentimata(move);
}

/** Beats added to the note (§21). */
const LENGTHENING: Record<string, number> = { klasma: 1, apli: 1, dipli: 2, tripli: 3 };

/** Shares of one beat: the previous note, this note, then the following ones (§22-24). */
const GORGA: Record<string, number[]> = {
  gorgon: [6, 6],
  'gorgon-dot-left': [9, 3],
  'gorgon-dot-right': [3, 9],
  digorgon: [4, 4, 4],
  'digorgon-dot-left': [6, 3, 3],
  'digorgon-dot-right': [3, 3, 6],
  'digorgon-dot-above': [3, 6, 3],
  trigorgon: [3, 3, 3, 3],
};

/** Beats added to the note after the κεντήματα (§25). */
const ARGA: Record<string, number> = { argon: 1, diargon: 2, triargon: 3 };

/** The signs of which a neume has one at most, because each says how long its notes are. */
export const LENGTHS = Object.keys(LENGTHENING);
export const DIVISIONS = [...Object.keys(GORGA), ...Object.keys(ARGA)];

/** By how many μόρια a δίεσις or ὕφεσις may move its note (§37). */
const ALTERATIONS = [2, 4, 6, 8, 10];
/** The accidental that moves a note by so much, such as `yfesi4` for -4. */
export const accidentalFor = (moria: number) => `${moria > 0 ? 'diesis' : 'yfesi'}${Math.abs(moria)}`;
const ACCIDENTALS = new Map(ALTERATIONS.flatMap((size) => [size, -size]).map((moria) => [accidentalFor(moria), moria]));
/** How far a sign moves its note, in μόρια, if it is an accidental. */
export const moriaOf = (sign: string) => ACCIDENTALS.get(sign);

/** The beats of a rest, if this is the name of one (§26): βαρεία with one dot per beat. */
export const restBeats = (name: string) => (/^rest[1-9]$/.test(name) ? Number(name.slice(4)) : undefined);

/** Signs of quality (§28-34) and the general ὕφεσις. What they do is up to the theory. */
const EXPRESSION = ['vareia', 'antikenoma', 'omalon', 'psifiston', 'eteron', 'endofonon', 'yfesi-geniki'];

/** Scales and χρόες are kept by name; what they mean is up to the theory. */
export type Phthora =
  | { kind: 'scale'; scale: string; note: string }
  | { kind: 'chroa'; chroa: string }
  | { kind: 'home' };

export interface WrittenNote {
  kind: 'note';
  move: number;
  ticks: number;
  phrase: number;
  accidental?: number;
  /** On the first note of its neume. Which of the `among` notes of the neume it stands on, the melody tells. */
  phthora?: Phthora & { among: number };
  expression: string[];
}
export interface Rest { kind: 'rest'; ticks: number; phrase: number }
/**
 * A μαρτυρία: checks that the melody has arrived where the score says. With `sets` it moves the melody there
 * instead, for a printed score with a neume before it that nobody could read yet. With `anew` a verse begins there,
 * in the scale of the ἦχος, whatever φθορά acted before it.
 */
export interface Martyria { kind: 'martyria'; note: string; sets?: true; anew?: true }
/** The drone from here on: a note, or `melody` where the drone voices sing along until the next change. */
export interface IsonChange { kind: 'ison'; note: string }
export const ALONG = 'melody';
export type ScoreItem = WrittenNote | Rest | Martyria | IsonChange;

/** What stands on the page, in order: one group of neumes, a rest, or a μαρτυρία. */
export type Written =
  | {
    kind: 'neume';
    name: string;
    signs: string[];
    /** Its notes in the melody. A rest has none. */
    first: number;
    count: number;
    /** What is sung here: "λί-" where the word goes on, "" where the syllable before is held. */
    syllable?: string;
  }
  | { kind: 'martyria'; note: string };

/** What a melody is sung for, in the order of the services: the kinds under which the app lists the melodies of an ἦχος. */
export const GENRES = ['psalms', 'stichera', 'troparia', 'katavasies', 'doxologies', 'liturgy'] as const;
export type Genre = (typeof GENRES)[number];

/** Which hymns an ἀπήχημα comes before. Without a style, all those of the ἦχος. */
export interface Before {
  mode: number;
  style?: Style;
  /** Sung at its own pitch. The others are moved so that they end on the base of the hymn. */
  asWritten?: true;
}
export const SIZES = ['small', 'large'] as const;
export type Size = (typeof SIZES)[number];
/** The formula that gives the ἦχος before a hymn. */
export interface Apichima { size: Size; before: Before[] }

export interface Score {
  title: string;
  /** The title for readers of English, where it is not the first words of a hymn. */
  titleEn?: string;
  mode: number;
  style: Style;
  genre?: Genre;
  /** The branch of the ἦχος that it belongs to, by its name in the theory, such as `legetos`. */
  branch?: string;
  tempo: number;
  start?: string;
  /** A phrase written for practice, not a traditional melody. */
  practice?: true;
  /** To learn a scale by: its notes stay where the scale has them, without έλξεις. */
  plain?: true;
  /** Only an ἀπήχημα has this. */
  apichima?: Apichima;
  /** Where it was read, for the user. */
  source?: string;
  /** Readings that a ψάλτης should judge, for the user. */
  doubts?: Label[];
  items: ScoreItem[];
  written: Written[];
}

export function parsePhthora(text: string): Phthora {
  if (text === 'home') return { kind: 'home' };
  const [, name, note] = /^(\w+)(?::(.+))?$/.exec(text) ?? [];
  if (!name) throw new Error(`Unknown phthora "@${text}"`);
  if (!note) return { kind: 'chroa', chroa: name };
  parseNote(note);
  return { kind: 'scale', scale: name, note };
}

/** Puts a line of words under the neumes written since the line before it. */
function setWords(line: string, neumes: (Written & { kind: 'neume' })[]) {
  const syllables = line.split(/\s+/).filter(Boolean);
  if (syllables.length !== neumes.length) {
    throw new Error(`"${line.trim()}" has ${syllables.length} syllables for ${neumes.length} neumes`);
  }
  neumes.forEach((neume, i) => {
    const held = syllables[i] === '_';
    if (!held && neume.name === 'kentimata') throw new Error(`κεντήματα cannot start the syllable "${syllables[i]}"`);
    neume.syllable = held ? '' : syllables[i];
  });
}

export function parseNeumes(text: string): Pick<Score, 'items' | 'written'> {
  const items: ScoreItem[] = [];
  const written: Written[] = [];
  let unsung: (Written & { kind: 'neume' })[] = [];
  let sung = false;
  let notes = 0;
  const timed: (WrittenNote | Rest)[] = [];
  /** Divisions waiting for the notes after the sign, applied once all notes exist. */
  const divisions: { at: number; shares: number[]; token: string }[] = [];
  let phrase = 0;

  const add = (item: WrittenNote | Rest) => { items.push(item); timed.push(item); };

  const read = (token: string) => {
    const mark = /^\[(ison:|verse:|=)?([a-z]+[,']*)\]$/.exec(token);
    if (mark) {
      if (mark[1] !== 'ison:' || mark[2] !== ALONG) parseNote(mark[2]);
      if (mark[1] === 'ison:') items.push({ kind: 'ison', note: mark[2] });
      else {
        items.push({ kind: 'martyria', note: mark[2], ...(mark[1] ? { sets: true as const } : {}), ...(mark[1] === 'verse:' ? { anew: true as const } : {}) });
        written.push({ kind: 'martyria', note: mark[2] });
        phrase++;
      }
      return;
    }
    if (token === 'stavros') { // §27: half a beat of silence taken from the note before
      const before = timed.at(-1);
      if (before?.kind !== 'note') throw new Error('stavros needs a note before it');
      divisions.push({ at: timed.length, shares: [6, 6], token });
      add({ kind: 'rest', ticks: BEAT, phrase });
      written.push({ kind: 'neume', name: token, signs: [], first: notes, count: 0 });
      return;
    }

    const [name, ...signs] = token.split('+');
    const rest = restBeats(name);
    const group = Object.hasOwn(GROUPS, name) ? GROUPS[name] : undefined;
    if (!rest && !group) throw new Error(`Unknown neume "${name}"`);

    const first = timed.length;
    if (rest) add({ kind: 'rest', ticks: BEAT * rest, phrase });
    else for (const move of group!.moves) add({ kind: 'note', move, ticks: BEAT, phrase, expression: [] });
    const neume = { kind: 'neume' as const, name, signs, first: notes, count: group?.moves.length ?? 0 };
    written.push(neume);
    if (group) unsung.push(neume);
    notes += neume.count;
    if (group?.impliedGorgon) divisions.push({ at: first, shares: GORGA.gorgon, token });

    const lengthNote = () => {
      if (group?.length === undefined) throw new Error(`"${name}" cannot be lengthened (in "${token}")`);
      return timed[first + group.length] as WrittenNote;
    };
    const gorgonIndex = () => {
      const index = rest ? 0 : group!.gorgon;
      if (index === undefined) throw new Error(`No rule for a gorgon on "${name}" (in "${token}")`);
      return first + index;
    };
    for (const sign of signs) {
      const accidental = moriaOf(sign);
      if (Object.hasOwn(LENGTHENING, sign)) lengthNote().ticks += BEAT * LENGTHENING[sign];
      else if (Object.hasOwn(GORGA, sign)) divisions.push({ at: gorgonIndex(), shares: GORGA[sign], token });
      else if (Object.hasOwn(ARGA, sign)) {
        if (name !== 'kentimata-oligon') throw new Error(`"${sign}" belongs on kentimata-oligon (in "${token}")`);
        divisions.push({ at: first, shares: GORGA.gorgon, token });
        lengthNote().ticks += BEAT * ARGA[sign];
      } else if (rest) throw new Error(`"${sign}" cannot stand on a rest (in "${token}")`);
      else {
        const last = timed.at(-1) as WrittenNote;
        if (accidental) (accidental > 0 ? timed[first + (group!.sharp ?? group!.moves.length - 1)] as WrittenNote : last).accidental = accidental;
        else if (sign.startsWith('@')) (timed[first] as WrittenNote).phthora = { ...parsePhthora(sign.slice(1)), among: group!.moves.length };
        else if (EXPRESSION.includes(sign)) {
          // A βαρεία stands before the group and acts on its first note, the others under its main sign.
          (timed[first + (sign === 'vareia' ? 0 : group!.length ?? 0)] as WrittenNote).expression.push(sign);
        }
        else throw new Error(`Unknown sign "${sign}" (in "${token}")`);
      }
    }
  };

  for (const line of text.replace(/#.*$/gm, '').split('\n')) {
    if (line.trimStart().startsWith('>')) {
      setWords(line.trimStart().slice(1), unsung);
      unsung = [];
      sung = true;
    } else line.split(/\s+/).filter(Boolean).forEach(read);
  }
  if (sung && unsung.length) throw new Error('The last neumes have no words');

  for (const { at, shares, token } of divisions) {
    shares.forEach((share, i) => {
      const item = timed[at - 1 + i];
      // At the very start there is no note to share the beat with; only this note shortens (Melling).
      if (!item && i === 0) return;
      if (!item) throw new Error(`"${token}" needs ${shares.length - 1 - i} more note(s) after it`);
      item.ticks -= BEAT - share;
      if (item.ticks <= 0) throw new Error(`"${token}" takes more time than its neighbour has`);
    });
  }
  return { items, written };
}

/** Such as `1, 2 heirmologic as written`. */
function parseBefore(text: string): Before[] {
  return text.split(',').map((part) => {
    const [, mode, style, asWritten] = /^\s*([1-8])(?: (?!as )(\w+))?( as written)?\s*$/.exec(part) ?? [];
    if (!mode || (style && !STYLES.includes(style as Style))) throw new Error(`Bad "before: ${text}"`);
    return { mode: Number(mode), ...(style ? { style: style as Style } : {}), ...(asWritten ? { asWritten: true } : {}) };
  });
}

/** `key: value` lines, a line with `---`, then the neumes. `>` starts a line of words, `#` a comment. */
export function parseScore(text: string): Score {
  const [head, body, ...extra] = text.split(/^---\s*$/m);
  if (body === undefined || extra.length) throw new Error('A score needs one "---" line between header and neumes');
  const fields = new Map<string, string>(), doubts: Label[] = [];
  for (const line of head.replace(/#.*$/gm, '').split('\n').filter((l) => l.trim())) {
    const at = line.indexOf(':');
    if (at < 0) throw new Error(`Bad header line "${line.trim()}"`);
    const key = line.slice(0, at).trim(), value = line.slice(at + 1).trim();
    if (key === 'doubt') doubts.push({ el: value, en: value });
    else if (key === 'doubt-en') { // the one before it, in English
      if (!doubts.length) throw new Error('"doubt-en" needs a "doubt" before it');
      doubts.at(-1)!.en = value;
    }
    else fields.set(key, value);
  }
  const mode = Number(fields.get('mode'));
  const style = fields.get('style') as Style;
  const tempo = Number(fields.get('tempo'));
  if (!(Number.isInteger(mode) && mode >= 1 && mode <= 8)) throw new Error('mode must be 1 to 8');
  if (!STYLES.includes(style)) throw new Error(`Unknown style "${style}"`);
  if (!(tempo > 0)) throw new Error('tempo must be a number of beats per minute');
  const genre = fields.get('genre') as Genre | undefined;
  if (genre && !GENRES.includes(genre)) throw new Error(`genre must be one of ${GENRES.join(', ')}`);
  const size = fields.get('apichima') as Size | undefined;
  if (size && !SIZES.includes(size)) throw new Error(`apichima must be ${SIZES.join(' or ')}`);
  return {
    title: fields.get('title') ?? '', titleEn: fields.get('title-en'), mode, style, ...(genre ? { genre } : {}), ...(fields.get('branch') ? { branch: fields.get('branch') } : {}), tempo, start: fields.get('start'), source: fields.get('source'),
    ...(fields.get('practice') === 'yes' ? { practice: true } : {}),
    ...(size ? { apichima: { size, before: parseBefore(fields.get('before') ?? '') } } : {}), ...(doubts.length ? { doubts } : {}), ...parseNeumes(body),
  };
}
