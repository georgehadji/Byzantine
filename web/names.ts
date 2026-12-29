// The Greek names of the neumes, for the labels of the correction screen and for screen readers.
import type { ReadItem } from '../src/reader/layout.ts';
import { greek } from './draw.ts';

const WHOLE: Record<string, string> = {
  'kentimata-oligon': 'Κεντήματα και ολίγον', 'apostrophos-syndesmos': 'Σύνδεσμος αποστρόφων', 'synecheia-elafron': 'Συνεχές ελαφρόν',
  'synecheia-elafron-kentimata': 'Συνεχές ελαφρόν και κεντήματα', 'elafron-apostrophos': 'Ελαφρόν και απόστροφος', stavros: 'Σταυρός',
};
const PARTS: Record<string, string> = {
  ison: 'ίσον', oligon: 'ολίγον', petasti: 'πεταστή', kentimata: 'κεντήματα', apostrophos: 'απόστροφος', elafron: 'ελαφρόν',
  chamili: 'χαμηλή', yporroi: 'υπορροή', kentima: 'κέντημα', ypsili: 'υψηλή', above: 'επάνω', right: 'δεξιά', left: 'αριστερά',
};
const SIGNS: Record<string, string> = {
  klasma: 'κλάσμα', apli: 'απλή', dipli: 'διπλή', tripli: 'τριπλή', gorgon: 'γοργόν', 'gorgon-dot-left': 'γοργόν παρεστιγμένο αριστερά',
  'gorgon-dot-right': 'γοργόν παρεστιγμένο δεξιά', digorgon: 'δίγοργον', 'digorgon-dot-left': 'δίγοργον παρεστιγμένο αριστερά',
  'digorgon-dot-above': 'δίγοργον παρεστιγμένο επάνω', 'digorgon-dot-right': 'δίγοργον παρεστιγμένο δεξιά', trigorgon: 'τρίγοργον', argon: 'αργόν',
  vareia: 'βαρεία', psifiston: 'ψηφιστόν', antikenoma: 'αντικένωμα', omalon: 'ομαλόν', eteron: 'έτερον', diesis2: 'δίεση', diesis4: 'δίεση 4 μορίων',
  yfesi2: 'ύφεση', yfesi4: 'ύφεση 4 μορίων', 'yfesi-geniki': 'γενική ύφεση', 'ph-ni2': 'φθορά του άνω Νη',
  'ph-soft-di': 'φθορά μαλακού χρωματικού (Δι)', 'ph-soft-pa': 'φθορά μαλακού χρωματικού (Κε)', 'ph-hard-di': 'φθορά σκληρού χρωματικού (Δι)',
  'ph-hard-pa': 'φθορά σκληρού χρωματικού (Πα)', 'ph-enharmonic': 'εναρμόνια φθορά', zygos: 'ζυγός', kliton: 'κλιτόν', spathi: 'σπάθη',
};

/** A neume with its signs, or only the signs if it has no name. */
export function nameOf({ kind, name, signs }: Pick<ReadItem, 'kind' | 'name' | 'signs'>): string {
  if (kind === 'martyria') return `Μαρτυρία του ${greek(name)}`;
  const rest = /^rest([1-9])$/.exec(name);
  const main = rest ? `Παύση ${rest[1]} ${rest[1] === '1' ? 'χρόνου' : 'χρόνων'}` : WHOLE[name] ?? name.split('-').map((part) => PARTS[part] ?? part).join(' ');
  const words = signs.map((sign) => SIGNS[sign] ?? `φθορά του ${greek(sign.slice(3))}`).join(', ');
  const text = [main, words].filter(Boolean).join(' με ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
