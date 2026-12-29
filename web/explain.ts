// What one sign means, in plain words: its name, its steps, its beats, and why its pitch moves.
import type { Performance } from '../src/engine.ts';
import { GROUPS } from '../src/neumes.ts';
import type { Cell, PhthoraSign } from '../src/page.ts';
import { THEORIES } from '../src/theories/index.ts';
import type { Family } from '../src/theory.ts';
import { greek } from './draw.ts';
import { nameOf } from './names.ts';

const { scales, chroai } = THEORIES.committee;
const scaleOf = (family: Family) => Object.values(scales).find(({ signs }) => signs === family)!.label.toLowerCase();

/** What each sign of quality does in this app; see `qualities` in src/theories/. */
const QUALITIES: Record<string, string> = {
  vareia: 'Βαρεία: ο φθόγγος τραγουδιέται με βάρος',
  psifiston: 'Ψηφιστόν: πιο δυνατά, και σβήνει στους επόμενους',
  antikenoma: 'Αντικένωμα: πιο δυνατά, και δένει με τον επόμενο που κατεβαίνει',
  omalon: 'Ομαλόν: η φωνή κυματίζει ως κοντά στον επάνω φθόγγο',
  eteron: 'Έτερον: η φωνή κυματίζει μαλακά και δένει με τον επόμενο',
  'yfesi-geniki': 'Γενική ύφεση: δεν ακούγεται ακόμη',
};

const FRACTIONS: [number, string][] = [[1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1 / 6, '⅙'], [5 / 6, '⅚']];
/** So many beats, such as "1½ χρόνος". */
function beatsInWords(beats: number): string {
  const whole = Math.floor(beats + 1e-6), rest = beats - whole;
  const part = rest < 1e-6 ? '' : FRACTIONS.find(([value]) => Math.abs(value - rest) < 1e-6)?.[1] ?? rest.toFixed(2).replace('0.', ',');
  return `${whole || ''}${part} ${whole === 0 ? 'του χρόνου' : whole === 1 && !part ? 'χρόνος' : 'χρόνοι'}`;
}
function movesInWords(move: number): string {
  if (!move) return 'ίδια φωνή';
  const size = Math.abs(move);
  return `${size} ${size === 1 ? 'φωνή' : 'φωνές'} ${move > 0 ? 'πάνω' : 'κάτω'}`;
}
const signed = (moria: number) => `${moria > 0 ? '+' : '−'}${Math.abs(moria)} μόρια`;

function phthoraName(sign: PhthoraSign): string {
  if ('chroa' in sign) return chroai[sign.chroa].label;
  return `φθορά του ${greek(sign.note)}`;
}

export interface Explanation { title: string; lines: string[] }

export function explain(sign: Cell, { melody }: Performance): Explanation {
  if (sign.kind === 'martyria') {
    return { title: `Μαρτυρία του ${greek(sign.note)}`, lines: [`Βεβαιώνει ότι η μελωδία έφτασε στον ${greek(sign.note)}.`, `Κλίμακα: ${scaleOf(sign.family)}.`] };
  }
  const name = nameOf({ kind: 'neume', name: sign.name, signs: sign.signs });
  const title = sign.phthora ? `${name}${sign.signs.length ? ', ' : ' με '}${phthoraName(sign.phthora)}` : name;
  if (!sign.count) return { title, lines: ['Η φωνή σωπαίνει.'] };
  const { moves } = GROUPS[sign.name];
  const lines = melody.slice(sign.first, sign.first + sign.count).flatMap((note, i) => {
    const said = [`${greek(note.name)}: ${movesInWords(moves[i])}, ${beatsInWords(note.beats)}`];
    if (note.attraction) {
      const where = /§\d+/.exec(note.attractionSource ?? '')?.[0];
      said.push(`Έλξη στον ${greek(note.name)}, ${signed(note.attraction)}: τον τραβά ο γειτονικός φθόγγος${where ? ` (Μουσική Επιτροπή 1881-83, ${where})` : ''}`);
    }
    if (note.accidental) said.push(`${note.accidental > 0 ? 'Δίεση' : 'Ύφεση'} στον ${greek(note.name)}, ${signed(note.accidental)}`);
    return said;
  });
  if (sign.phthora) {
    lines.push('chroa' in sign.phthora ? `${phthoraName(sign.phthora)}: αλλάζει τα διαστήματα γύρω από τον φθόγγο`
      : `Φθορά: από εδώ η μελωδία ακολουθεί την κλίμακα «${scaleOf(sign.phthora.family)}»`);
  }
  for (const quality of sign.signs) if (Object.hasOwn(QUALITIES, quality)) lines.push(QUALITIES[quality]);
  return { title, lines: lines.map((line) => `${line}.`) };
}
