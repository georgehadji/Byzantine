// The 1881-83 Patriarchal Committee. It writes τμήματα (36 to the octave), so every
// number here is twice the printed one. "§" refers to its Στοιχειώδης Διδασκαλία
// (Constantinople 1888); see docs/theory.md. Rules it calls "sometimes" are left out.
import { always, beside, dwellsOn, endsOn, falling, isPeak, rising, rule } from '../theory.ts';
import { parseNote } from '../notes.ts';
import type { Attraction, Mode, Theory } from '../theory.ts';

const scales: Theory['scales'] = {
  diatonic: { label: { el: 'Διατονική', en: 'Diatonic' }, from: 'ni', steps: [12, 10, 8, 12, 12, 10, 8], signs: 'diatonic' }, // §7, §55
  soft: { label: { el: 'Μαλακή χρωματική', en: 'Soft chromatic' }, from: 'ni', steps: [8, 14, 8, 12, 8, 14, 8], signs: 'soft' }, // §65
  hard: { label: { el: 'Σκληρή χρωματική', en: 'Hard chromatic' }, from: 'pa', steps: [6, 20, 4, 12, 6, 20, 4], signs: 'hard' }, // §96
  hardDiatonic: { label: { el: 'Σκληρή χρωματική κάτω, διατονική άνω', en: 'Hard chromatic below, diatonic above' }, from: 'pa', steps: [6, 20, 4, 12, 10, 8, 12], signs: 'hard' }, // §96 note 1: Δι upwards is diatonic
  enharmonic: { label: { el: 'Εναρμόνια', en: 'Enharmonic' }, from: 'ga', steps: [12, 12, 6, 12, 12, 12, 6], signs: 'enharmonic' }, // §73, §104
  diatonicEnharmonic: { label: { el: 'Διατονική κάτω, εναρμόνια άνω', en: 'Diatonic below, enharmonic above' }, from: 'pa', steps: [10, 8, 12, 12, 6, 12, 12], signs: 'diatonic' }, // §88, second scale
};

const YEARS = '1881-\u206083'; // the line never breaks inside it
const label: Theory['label'] = { el: `Μουσική Επιτροπή ${YEARS}`, en: `Music Committee ${YEARS}` };
const about: Theory['about'] = {
  el: `Διαστήματα και έλξεις κατά την Πατριαρχική Μουσική Επιτροπή, ${YEARS}`,
  en: `Intervals and attractions follow the Patriarchal Music Committee of ${YEARS}`,
};

// §122
const chroai: Theory['chroai'] = {
  spathi: { label: { el: 'Σπάθη', en: 'Spathi' }, on: 'ke', moved: { '-1': -4, '0': 0, '1': 4 } },
  zygos: { label: { el: 'Ζυγός', en: 'Zygos' }, on: 'di', moved: { '-4': -42, '-3': -24, '-2': -20, '-1': -4, '0': 0 } },
  kliton: { label: { el: 'Κλιτόν', en: 'Kliton' }, on: 'di', moved: { '-4': -42, '-3': -30, '-2': -16, '-1': -4, '0': 0 } },
};

// §29-33. The book says what each sign does; the decibels are the engine's choice.
const qualities: Theory['qualities'] = {
  vareia: { force: 4 }, // §29: with weight, so that it stands out from its neighbours
  antikenoma: { force: 3, joins: (beats, next) => beats > 1 && next < 0 }, // §30
  omalon: { wave: { touches: 2, reach: 1, flatter: 2 } }, // §31, as its example is written out
  psifiston: { force: 4, fade: 3 }, // §32: its effect covers three or four characters
  eteron: { wave: { touches: 2, reach: 0.5, flatter: 0 }, joins: () => true }, // §33: softer and weaker than the ὁμαλόν
};

const plagalFourth: Attraction[] = [
  rule('pa', 4, rising, '§114'),
  rule('pa', 2, always, '§114 (mostly)'),
  rule('vou', 2, rising, '§114'),
  rule('ga', 4, rising, '§114'),
  rule('zo', 4, rising, '§114'),
];
const firstDiphonic = rule('di', -4, (c) => dwellsOn('ga')(c) && c.phraseMax <= c.step, '§60');
const hardGa = rule('ga', 2, (c) => dwellsOn('di')(c) && !falling(c), '§99');

const first: Mode = { base: 'pa', scale: 'diatonic', attractions: [firstDiphonic] };
const firstHeirmologic = [
  rule('vou', 2, rising, '§59'),
  rule('ga', 8, rising, '§59'),
  rule('zo', -6, (c) => isPeak(c) || falling(c), '§59'),
];
/**
 * The one place where the app goes beyond the book, by the user's choice: it gives these for the εἱρμολογικόν only.
 * Where the melody dwells on Γα its own rule (§60) lowers Δι, so Γα stays; both together would leave no step between them.
 */
const borrowed = firstHeirmologic.map((r): Attraction => ({
  ...r, source: 'taken over from the εἱρμολογικόν', when: (c) => r.when(c) && !(r.note === 'ga' && dwellsOn('ga')(c)),
}));
const second: Mode = { base: 'di', scale: 'soft', attractions: [rule('ga', 4, rising, '§68')] };
const third: Mode = { base: 'ga', scale: 'enharmonic', attractions: [rule('vou', 2, rising, '§76')] };
const plagalFirst: Mode = {
  base: 'pa', scale: 'diatonic',
  attractions: [rule('zo', -6, (c) => isPeak(c) && falling(c), '§91')],
};
const plagalSecond: Mode = { base: 'pa', scale: 'hard', attractions: [hardGa] };
const grave: Mode = {
  base: 'ga', scale: 'enharmonic',
  attractions: [
    rule('ke', 2, rising, '§107 (mostly)'),
    rule('pa', 2, rising, '§107 (mostly)'),
    rule('vou', 2, rising, '§107'),
  ],
};
const plagalFourthMode: Mode = { base: 'ni', scale: 'diatonic', attractions: plagalFourth };

const modes: Theory['modes'] = {
  1: {
    sticheraric: { ...first, attractions: [firstDiphonic, ...borrowed] },
    papadic: first,
    heirmologic: {
      base: 'pa', scale: 'diatonic',
      attractions: firstHeirmologic,
    },
  },
  2: {
    sticheraric: second,
    papadic: second,
    // §67 note 1: the heirmologic melodies of Β΄ and πλ. Β΄ use each other's scale.
    heirmologic: plagalSecond,
  },
  3: {
    sticheraric: third,
    heirmologic: third,
    // p. 53 note 1: Νη is carried to Γα and the melody follows πλ. Δ΄.
    papadic: { base: 'ga', baseNamed: 'ni', scale: 'diatonic', attractions: plagalFourth },
  },
  4: {
    sticheraric: { base: 'pa', scale: 'diatonic', attractions: [rule('ga', 2, rising, '§83')] },
    heirmologic: {
      base: 'vou', scale: 'diatonic',
      attractions: [
        rule('pa', 6, rising, '§83 (mostly)'),
        rule('zo', -2, (c) => falling(c) && (c.previous ?? c.step) < c.step, '§83'),
      ],
    },
    papadic: {
      base: 'di', scale: 'diatonic',
      attractions: [
        rule('ke', 4, dwellsOn('zo'), '§83'),
        rule('ke', 2, always, '§83 (mostly)'),
        rule('ga', 8, rising, '§83 with §59'),
      ],
    },
  },
  5: {
    sticheraric: plagalFirst,
    papadic: plagalFirst,
    // §91: from Κε the melody moves up and down as if from Πα. The Ζω of the book is then Βου, and its Πα the low Δι.
    heirmologic: { base: 'ke', baseNamed: 'pa', scale: 'diatonic', attractions: [rule('vou', -6, endsOn(parseNote('di,')), '§91')] },
  },
  6: {
    sticheraric: plagalSecond,
    papadic: plagalSecond,
    heirmologic: { base: 'di', scale: 'soft', attractions: [hardGa] },
  },
  7: {
    sticheraric: grave,
    heirmologic: grave,
    papadic: {
      base: 'zo,', scale: 'diatonic',
      attractions: [rule('ga', 6, rising, '§107'), rule('ke', 6, beside('zo'), '§107')],
    },
  },
  8: { sticheraric: plagalFourthMode, heirmologic: plagalFourthMode, papadic: plagalFourthMode },
};

const { heirmologic: legetos } = modes[4], { papadic: protovarys } = modes[7], { heirmologic: softHeirmologic } = modes[6];
/** What the monastery's lists keep apart. The scales are the book's own; that these melodies use them is told by the μαρτυρίες of the lists (docs/formulas.md). */
const branches: Theory['branches'] = {
  1: { tetraphonic: { label: { el: 'Τετράφωνος', en: 'Tetraphonic' }, modes: { papadic: first } } },
  2: {
    soft: { label: { el: 'Μαλακό χρώμα', en: 'Soft chromatic' }, modes: { heirmologic: softHeirmologic } },
    hard: { label: { el: 'Σκληρό χρώμα', en: 'Hard chromatic' }, modes: { papadic: plagalSecond } },
  },
  4: {
    legetos: { label: { el: 'Λέγετος', en: 'Legetos' }, modes: { papadic: legetos } },
    soft: { label: { el: 'Μαλακό χρώμα', en: 'Soft chromatic' }, modes: { heirmologic: softHeirmologic } },
  },
  6: {
    soft: { label: { el: 'Μαλακό χρώμα', en: 'Soft chromatic' }, modes: { sticheraric: second } },
    hard: { label: { el: 'Σκληρό χρώμα', en: 'Hard chromatic' }, modes: { heirmologic: plagalSecond } },
  },
  7: { protovarys: { label: { el: 'Πρωτόβαρυς', en: 'Protovarys' }, modes: { sticheraric: protovarys, heirmologic: protovarys } } },
  8: { triphonic: { label: { el: 'Τρίφωνος', en: 'Triphonic' }, modes: { heirmologic: { base: 'ga', baseNamed: 'ni', scale: 'diatonic', attractions: plagalFourth } } } }, // §111
};

/** §118-119: a φθορά is the way from one ἦχος to another, and each ἦχος has its own. */
const ledTo: Theory['ledTo'] = ({ scale, note }, style) => {
  // §67 note 1: in the εἱρμολογικόν Β΄ and πλ. Β΄ use each other's scale.
  if (scale === 'soft') return modes[style === 'heirmologic' ? 6 : 2][style];
  if (scale === 'hard') return modes[style === 'heirmologic' ? 2 : 6][style];
  if (scale === 'enharmonic') return third; // §110: that of Βαρύς works as in Γ΄
  if (scale !== 'diatonic') return undefined;
  const diatonic: Record<string, Mode> = {
    pa: modes[1][style], vou: modes[4].heirmologic, ga: third, di: modes[4].papadic, ke: modes[1][style], zo: modes[7].papadic, ni: modes[8][style],
  };
  return diatonic[note.replace(/[,']/g, '')];
};

export const committee: Theory = { label, about, scales, baseScale: 'diatonic', chroai, qualities, modes, branches, ledTo };
