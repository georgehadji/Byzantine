// Draws neumes with the EZ fonts of St. Anthony's Monastery (web/fonts/).
// Another neume font needs another file like this one; nothing else changes.
import { restBeats } from '../src/neumes.ts';
import { LIKE_DI } from '../src/notes.ts';
import type { NoteName } from '../src/notes.ts';
import type { MartyriaCell, NeumeCell, PhthoraSign } from '../src/page.ts';
import type { Family } from '../src/theory.ts';
import { METRICS } from './ez-metrics.ts';
import type { Metrics } from './ez-metrics.ts';

type Font = keyof typeof METRICS;
/** A font and the key that types the glyph in it. */
type Glyph = readonly [Font, string];
const p = (key: string): Glyph => ['psaltica', key];
const f = (key: string): Glyph => ['fthora', key];
const s1 = (key: string): Glyph => ['special-1', key];
const s2 = (key: string): Glyph => ['special-2', key];

/** One glyph in its place, in ems from the left end of the baseline. */
export interface Piece { font: Font; text: string; x: number; y: number; red: boolean; /** Not printed: the app adds it. */ added?: true }
/** `top`: how high its ink reaches over the baseline, in ems. */
export interface Drawing { pieces: Piece[]; width: number; top: number }

const NEUMES: Record<string, Glyph> = {
  ison: p('0'), oligon: p('1'), petasti: p('q'), kentimata: p('`'),
  apostrophos: p('!'), elafron: p('@'), chamili: p('$'), yporroi: p(')'),
  'synecheia-elafron': p('_'), 'apostrophos-syndesmos': s1('O'),
  'elafron-apostrophos': p('#'), 'chamili-apostrophos': p('%'), 'chamili-elafron': p('^'),
  'chamili-elafron-apostrophos': p('&'), 'chamili-chamili': p('*'),
  'petasti-ison': p('p'), 'petasti-oligon': p('w'), 'petasti-apostrophos': p('Q'),
  'petasti-elafron': p('W'), 'petasti-elafron-apostrophos': p('E'),
  'oligon-kentima': p('2'), 'oligon-kentima-above': p('3'), 'oligon-ypsili-right': p('4'), 'oligon-ypsili-left': p('5'),
  'oligon-kentima-ypsili-right': p('6'), 'oligon-kentima-ypsili-above': p('7'), 'oligon-ypsili-ypsili': p('8'),
  'petasti-kentima-above': p('e'), 'petasti-ypsili-right': p('r'), 'petasti-ypsili-left': p('t'),
  'petasti-kentima-ypsili-right': p('y'), 'petasti-kentima-ypsili-above': p('u'), 'petasti-ypsili-ypsili': p('i'),
  'ison-kentimata': p('P'), 'oligon-kentimata': p('O'), 'kentimata-oligon': p('o'),
  'apostrophos-kentimata': p('U'), 'elafron-kentimata': p('Y'), 'yporroi-kentimata': s1('t'),
  'elafron-apostrophos-kentimata': p('T'), 'synecheia-elafron-kentimata': s1('y'),
  'oligon-ypsili-right-kentimata': s1('u'), 'oligon-ypsili-left-kentimata': s1('i'),
  stavros: p('+'),
};

interface Mark { glyph: Glyph; side: 'above' | 'below'; red?: true }
const MARKS: Record<string, Mark> = {
  gorgon: { glyph: p('s'), side: 'above', red: true },
  'gorgon-dot-left': { glyph: p('h'), side: 'above', red: true },
  'gorgon-dot-right': { glyph: s1('H'), side: 'above', red: true },
  digorgon: { glyph: p('d'), side: 'above', red: true },
  'digorgon-dot-left': { glyph: s1('d'), side: 'above', red: true },
  'digorgon-dot-above': { glyph: s1('k'), side: 'above', red: true },
  'digorgon-dot-right': { glyph: s1('C'), side: 'above', red: true },
  trigorgon: { glyph: p('f'), side: 'above', red: true },
  argon: { glyph: p('g'), side: 'above', red: true },
  diargon: { glyph: p('G'), side: 'above', red: true },
  triargon: { glyph: s1('J'), side: 'above', red: true },
  klasma: { glyph: p('a'), side: 'above' },
  apli: { glyph: p(';'), side: 'below' },
  dipli: { glyph: p('k'), side: 'below' },
  tripli: { glyph: s1(';'), side: 'below' },
  psifiston: { glyph: p("'"), side: 'below' },
  antikenoma: { glyph: p('"'), side: 'below' },
  omalon: { glyph: p('{'), side: 'below' },
  eteron: { glyph: p(']'), side: 'below' },
  'yfesi-geniki': { glyph: f('5'), side: 'above', red: true },
  diesis2: { glyph: f('='), side: 'below', red: true },
  diesis4: { glyph: f(']'), side: 'below', red: true },
  diesis6: { glyph: f(';'), side: 'below', red: true },
  diesis8: { glyph: s2('+'), side: 'below', red: true },
  yfesi2: { glyph: f('-'), side: 'above', red: true },
  yfesi4: { glyph: f('['), side: 'above', red: true },
  yfesi6: { glyph: f("'"), side: 'above', red: true },
  yfesi8: { glyph: s2('='), side: 'above', red: true },
  'drone-ni': { glyph: s2('c'), side: 'above', red: true },
  'drone-pa': { glyph: s2('v'), side: 'above', red: true },
  'drone-vou': { glyph: s2('b'), side: 'above', red: true },
  'drone-ga': { glyph: s2('n'), side: 'above', red: true },
  'drone-di': { glyph: s2('m'), side: 'above', red: true },
  'drone-ke': { glyph: s2(','), side: 'above', red: true },
  'drone-zo': { glyph: s2('.'), side: 'above', red: true },
  'drone-melody': { glyph: s2('/'), side: 'above', red: true },
};

const isLikeDi = (note: string) => LIKE_DI.includes(note as NoteName);
const plain = (note: string) => note.replace(/[,']/g, '');

const DIATONIC: Record<string, Glyph> = {
  ni: f('d'), pa: f('f'), vou: f('g'), ga: f('h'), di: f('j'), ke: f('k'), zo: f('l'), "ni'": f('7'),
};
const CHROAI: Record<string, Glyph> = { zygos: f('8'), kliton: f('9'), spathi: f('`') };

function phthoraGlyph(sign: PhthoraSign): Glyph {
  if ('chroa' in sign) return known(CHROAI, sign.chroa);
  const note = plain(sign.note);
  const byFamily: Record<Family, Glyph> = {
    diatonic: DIATONIC[sign.note] ?? DIATONIC[note],
    soft: isLikeDi(note) ? f('2') : f('4'),
    hard: isLikeDi(note) ? f('6') : f('1'),
    enharmonic: f('0'),
  };
  return byFamily[sign.family];
}

function known<T>(table: Record<string, T>, name: string): T {
  if (!Object.hasOwn(table, name)) throw new Error(`The EZ fonts have no sign for "${name}"`);
  return table[name];
}

/** Where the ink of a sign is. */
interface Box { left: number; bottom: number; right: number; top: number }
const EM = 2048;
/** White kept between two signs. */
const GAP = 90;
const metrics = ([font, key]: Glyph) => (METRICS[font] as unknown as Record<string, Metrics>)[key];
const middle = (box: Box) => (box.left + box.right) / 2;

/** Lays glyphs side by side or over each other, in font units. */
class Sheet {
  pieces: Piece[] = [];
  /** The highest ink. */
  top = 0;
  put([font, key]: Glyph, x: number, y: number, red = false): Box {
    const [, left, bottom, right, top] = metrics([font, key]);
    this.pieces.push({ font, text: String.fromCharCode(0xf000 + key.charCodeAt(0)), x: x / EM, y: y / EM, red });
    this.top = Math.max(this.top, top + y);
    return { left: left + x, bottom: bottom + y, right: right + x, top: top + y };
  }
  /** Puts the ink so that its middle is at `x` and its lower or upper edge at `y`. */
  centre(glyph: Glyph, x: number, edge: 'bottom' | 'top', y: number, red = false): Box {
    const [, left, bottom, right, top] = metrics(glyph);
    return this.put(glyph, x - (left + right) / 2, y - (edge === 'bottom' ? bottom : top), red);
  }
}

/** Whether the fonts can draw it. */
export const canDraw = (name: string) => Object.hasOwn(NEUMES, name.replace(/(?<=.)-kentimata$/, '')) || Object.hasOwn(NEUMES, name) || restBeats(name) !== undefined;

/** Signs above stand over the part of the neume they belong to: a share of its width. */
const ABOVE: Record<string, number> = { 'ison-kentimata': 0.82, 'elafron-kentimata': 0.84, 'apostrophos-kentimata': 0.78, 'synecheia-elafron': 0.65, 'apostrophos-syndesmos': 0.75 };
/** The hook of the ἴσον and the arch of the ἐλαφρόν rise at one side only, so signs may stand lower than their top. */
const HOLLOW: Record<string, number> = { ison: 330, 'synecheia-elafron': 0 };

export function drawNeume({ name, signs, phthora, count, attractions = [] }: Pick<NeumeCell, 'name' | 'signs' | 'phthora' | 'attractions'> & { count?: number }): Drawing {
  const sheet = new Sheet();
  const rest = restBeats(name);
  if (rest) { // βαρεῖα with one dot for each beat
    let { right } = sheet.put(p('\\'), 0, 0);
    for (let i = 0; i < rest; i++) right = sheet.centre(p(';'), right + 170 + (i && 120), 'bottom', 1750).right;
    return { pieces: sheet.pieces, width: (right + 150) / EM, top: sheet.top / EM };
  }
  // Κεντήματα over a leap that has no glyph of its own with them.
  const over = !Object.hasOwn(NEUMES, name) && name.endsWith('-kentimata');
  const glyph = known(NEUMES, over ? name.replace(/-kentimata$/, '') : name);
  let x = 0;
  if (signs.includes('vareia')) {
    sheet.put(p('\\'), 0, 0);
    x = metrics(p('\\'))[0];
  }
  const base = sheet.put(glyph, x, 0);
  const petasti = name.startsWith('petasti');
  let top = base.top - (HOLLOW[name] ?? 0);
  if (over) top = sheet.centre(NEUMES.kentimata, middle(base), 'bottom', top + GAP).top;
  let bottom = base.bottom;
  /** The uppermost sign over the neume. */
  let highest: Box | undefined;
  const overX = base.left + (base.right - base.left) * (ABOVE[name] ?? 0.5);

  const marks = signs.filter((sign) => sign !== 'vareia').map((sign) => {
    // A πεταστή and the high leaps leave no room above.
    const under = sign === 'klasma' && (petasti || /ypsili|above/.test(name));
    return { sign, ...known(MARKS, sign), ...(under ? { side: 'below' as const } : {}) };
  });
  const crowded = marks.some(({ side }) => side === 'above');
  const all = phthora
    ? [...marks, { sign: 'phthora', glyph: phthoraGlyph(phthora), side: crowded ? 'below' as const : 'above' as const, red: true as const }]
    : marks;
  // Lengthening and quality lie close to the neume, the signs of the scale outside them.
  const outside = (sign: string) => Number(/^(diesis|yfesi|phthora|drone)/.test(sign));
  for (const { sign, glyph: mark, side, red } of all.sort((a, b) => outside(a.sign) - outside(b.sign))) {
    // A ὑψηλή at the right end leaves room at the left, as the printers use it; over it the sign would reach the words above.
    if (side === 'above' && outside(sign) && /^oligon.*ypsili-right$/.test(name)) {
      sheet.centre(mark, base.left + (base.right - base.left) * 0.2, 'bottom', metrics(NEUMES.oligon)[4] + GAP, red);
    } else if (side === 'above') {
      highest = sheet.centre(mark, overX, 'bottom', top + GAP, red);
      top = highest.top;
    } else if (sign === 'psifiston') {
      // Its bowl takes in a κέντημα or κεντήματα hanging from the ὀλίγον.
      const hanging = ['oligon-kentima', 'kentimata-oligon'].includes(name);
      bottom = sheet.centre(mark, middle(base) + (hanging ? 220 : 0), 'top', bottom + (hanging ? 170 : -GAP)).bottom;
    } else {
      const aside = { klasma: 0.62, omalon: 0.85, eteron: 0.95 }[sign] ?? 0.5; // the last two reach to the next neume
      bottom = sheet.centre(mark, base.left + (base.right - base.left) * aside, 'top', bottom - GAP, red).bottom;
    }
  }
  // The έλξεις stand outside everything that is printed. Those of a group follow each other as its notes do.
  const printed = sheet.pieces.length;
  for (const { of, sign } of attractions) {
    if (!Object.hasOwn(MARKS, sign)) continue; // a school may move a note by an amount that has no sign
    const { glyph: mark, side, red } = MARKS[sign];
    const at = base.left + (base.right - base.left) * ((count ?? 1) > 1 ? 0.22 + 0.56 * of : side === 'above' ? ABOVE[name] ?? 0.5 : 0.5);
    if (side === 'below') sheet.centre(mark, at, 'top', bottom - GAP, red);
    else if (highest) sheet.put(mark, highest.right + GAP - metrics(mark)[1], highest.bottom - metrics(mark)[2], red); // beside it: higher it would reach the words above
    else sheet.centre(mark, at, 'bottom', top + GAP, red);
  }
  for (const piece of sheet.pieces.slice(printed)) piece.added = true;
  return { pieces: sheet.pieces, width: (x + metrics(glyph)[0]) / EM, top: sheet.top / EM };
}

const LETTERS: Record<string, Glyph> = { ni: p('c'), pa: p('v'), vou: p('b'), ga: p('n'), di: p('m'), ke: p(','), zo: p('.') };

/** The keys of the diatonic signs, with `<` where two dots stand over them. */
const STATIONS: Record<string, string> = {
  ni: 'C', pa: 'V', vou: 'B', ga: 'N', di: '<C', ke: '<V', zo: 'B',
  'zo,': '>', "ni'": 'N', "pa'": '<C', // by the τροχός
};

/** What stands under the letter, as the keys that type it in the monastery's scores. */
export function stationKeys({ note, called = note, family }: Pick<MartyriaCell, 'note' | 'called' | 'family'>): string {
  const likeDi = isLikeDi(plain(called)) || note === "pa'" && called === note; // by the τροχός
  if (family === 'soft') return likeDi ? '<?' : 'r';
  if (family === 'hard') return likeDi ? 'M' : '?';
  if (family === 'enharmonic' && note === 'zo') return 'N'; // it stands a semitone above Κε
  const own = STATIONS[note] ?? STATIONS[plain(note)], sign = called === note ? own : STATIONS[plain(called)];
  return own.at(-1) === sign.at(-1) ? own : sign; // the τροχός gives a note another name and the same sign
}

export function drawMartyria(cell: Pick<MartyriaCell, 'note' | 'called' | 'family'>): Drawing {
  const { note } = cell;
  const sheet = new Sheet();
  const keys = stationKeys(cell), dots = keys.startsWith('<'), key = keys.at(-1)!;
  const sign = key === 'r' ? f(key) : p(key);
  const [, left, , right] = metrics(sign);
  const width = Math.max(right - left, 900) + 260;
  const letter = sheet.centre(known(LETTERS, plain(note)), width / 2, 'bottom', 1000, true);
  if (note.endsWith("'")) sheet.centre(p('/'), letter.right + 120, 'top', letter.top + 150, true);
  let y = letter.bottom - GAP;
  if (dots) y = sheet.centre(p('<'), width / 2, 'top', y, true).bottom - 50;
  sheet.centre(sign, width / 2, 'top', y, true);
  return { pieces: sheet.pieces, width: width / EM, top: sheet.top / EM };
}
