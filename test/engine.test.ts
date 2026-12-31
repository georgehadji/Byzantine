import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { perform } from '../src/engine.ts';
import { GROUPS, parseNeumes, parseScore } from '../src/neumes.ts';
import type { WrittenNote } from '../src/neumes.ts';
import { noteName, parseNote } from '../src/notes.ts';
import type { Style } from '../src/notes.ts';
import { interval } from '../src/theory.ts';
import { THEORIES } from '../src/theories/index.ts';

const { scales, modes } = THEORIES.committee;

const run = (mode: number, style: Style, neumes: string, start?: string) =>
  perform(parseScore(`mode: ${mode}\nstyle: ${style}\ntempo: 60\n${start ? `start: ${start}\n` : ''}---\n${neumes}`)).melody;
const pitches = (...args: Parameters<typeof run>) => run(...args).map((n) => n.moria);
const beats = (neumes: string) => parseNeumes(neumes).items.flatMap((i) => ('ticks' in i ? [i.ticks / 12] : []));
const near = (actual: number[], expected: number[]) => {
  assert.equal(actual.length, expected.length);
  actual.forEach((x, i) => assert.ok(Math.abs(x - expected[i]) < 1e-9, `${actual} should be ${expected}`));
};

test('every scale fills the octave and matches the printed τμήματα', () => {
  for (const { steps } of Object.values(scales)) assert.equal(steps.reduce((a, b) => a + b), 72);
  // From the scan of the 1888 book, in τμήματα: §55, §65, §73/§104, §96.
  const printed = {
    diatonic: ['pa', 5, 4, 6, 6, 5, 4, 6], soft: ['ni', 4, 7, 4, 6, 4, 7, 4],
    enharmonic: ['ga', 6, 6, 3, 6, 6, 6, 3], hard: ['pa', 3, 10, 2, 6, 3, 10, 2],
  } as const;
  for (const [scale, [from, ...steps]] of Object.entries(printed)) {
    steps.forEach((s, i) => {
      const low = parseNote(from) + i;
      assert.equal(interval(scales[scale], low, low + 1), 2 * s, `${scale} ${noteName(low)}`);
    });
  }
  assert.equal(interval(scales.hardDiatonic, 1, 4), 30);
  assert.equal(interval(scales.diatonicEnharmonic, 5, 6), 6);
});

test('note names round-trip across the range', () => {
  for (let s = -10; s <= 15; s++) assert.equal(parseNote(noteName(s)), s);
  assert.throws(() => parseNote('do'));
});

test('compound neumes have the values of the table on p. 37', () => {
  const table: Record<string, number[]> = {
    ison: [0], oligon: [1], petasti: [1], kentimata: [1], 'oligon-kentimata': [1, 1], 'kentimata-oligon': [1, 1],
    'oligon-kentima': [2], 'oligon-kentima-above': [3], 'oligon-ypsili-right': [4], 'oligon-ypsili-left': [5],
    'oligon-kentima-ypsili-right': [6], 'oligon-kentima-ypsili-above': [7], 'petasti-ypsili-left': [5],
    'oligon-kentima-kentimata': [2, 1], 'oligon-ypsili-right-kentimata': [4, 1], 'ison-kentimata': [0, 1],
    apostrophos: [-1], elafron: [-2], yporroi: [-1, -1], 'synecheia-elafron': [-1, -1], chamili: [-4],
    'elafron-apostrophos': [-3], 'chamili-apostrophos': [-5], 'chamili-elafron': [-6],
    'petasti-ison': [0], 'petasti-oligon': [2], 'petasti-kentima-above': [3], 'petasti-apostrophos': [-1],
    'apostrophos-syndesmos': [-1, -1], 'chamili-elafron-apostrophos': [-7], 'elafron-kentimata': [-2, 1], 'yporroi-kentimata': [-1, -1, 1],
  };
  for (const [name, moves] of Object.entries(table)) assert.deepEqual(GROUPS[name].moves, moves, name);
});

test('time signs follow §20-27', () => {
  near(beats('ison oligon+klasma oligon+dipli oligon+tripli'), [1, 2, 3, 4]);
  near(beats('ison oligon+gorgon'), [0.5, 0.5]);
  near(beats('ison+klasma oligon+gorgon'), [1.5, 0.5]);
  near(beats('ison oligon+gorgon-dot-left'), [0.75, 0.25]);
  near(beats('ison oligon+gorgon-dot-right'), [0.25, 0.75]);
  near(beats('ison oligon+digorgon oligon'), [1 / 3, 1 / 3, 1 / 3]);
  near(beats('ison oligon+digorgon-dot-left oligon'), [0.5, 0.25, 0.25]);
  near(beats('ison oligon+digorgon-dot-right oligon'), [0.25, 0.25, 0.5]);
  near(beats('ison oligon+digorgon-dot-above oligon'), [0.25, 0.5, 0.25]);
  near(beats('ison oligon+trigorgon oligon oligon'), [0.25, 0.25, 0.25, 0.25]);
  near(beats('ison yporroi+apli'), [1, 1, 2]);
  near(beats('ison yporroi+gorgon'), [0.5, 0.5, 1]);
  near(beats('ison synecheia-elafron'), [0.5, 0.5, 1]);
  near(beats('ison rest1 oligon rest2'), [1, 1, 1, 2]);
  near(beats('ison rest1+gorgon'), [0.5, 0.5]);
  near(beats('ison stavros oligon'), [0.5, 0.5, 1]);
});

test('αργόν equals its printed analysis: γοργόν on the κεντήματα, longer ολίγον (§25)', () => {
  near(beats('ison kentimata-oligon+argon'), beats('ison kentimata+gorgon oligon+klasma'));
  near(beats('ison kentimata-oligon+diargon'), beats('ison kentimata+gorgon oligon+dipli'));
  near(beats('ison kentimata-oligon+triargon'), beats('ison kentimata+gorgon oligon+tripli'));
});

test('bad scores are refused, not guessed', () => {
  for (const bad of ['foo', 'oligon+foo', 'kentimata+klasma', 'yporroi-kentimata+gorgon', 'oligon+argon',
    'ison oligon+digorgon', 'ison oligon+gorgon oligon+gorgon', 'stavros', 'constructor', 'ison+@soft:do', 'rest1+vareia']) {
    assert.throws(() => parseNeumes(bad), Error, bad);
  }
  assert.throws(() => run(1, 'sticheraric', 'ison oligon [ga]'), /lead to vou/);
  for (const unknown of ['soft', 'constructor', 'major:pa']) {
    assert.throws(() => run(1, 'sticheraric', `ison+@${unknown}`), /This theory has no/, unknown);
  }
  assert.throws(() => parseScore('mode: 9\nstyle: papadic\ntempo: 60\n---\nison'));
});

test('attractions of each mode (moria, twice the printed τμήματα)', () => {
  // §59: Βου +1 and Γα +4 going up, natural going down.
  assert.deepEqual(pitches(1, 'heirmologic', 'ison oligon oligon oligon apostrophos apostrophos apostrophos'),
    [12, 24, 38, 42, 30, 22, 12]);
  // §59: Ζω -3 when it is the peak; natural on the way to Νη, -3 on the way back.
  assert.deepEqual(pitches(1, 'heirmologic', 'ison oligon apostrophos', 'ke'), [54, 58, 54]);
  assert.deepEqual(pitches(1, 'heirmologic', 'ison oligon oligon apostrophos apostrophos', 'ke'), [54, 64, 72, 58, 54]);
  // Beyond the book: the στιχηραρικόν of Α΄ takes them over too, the παπαδικόν does not.
  assert.deepEqual(pitches(1, 'sticheraric', 'ison oligon oligon oligon+tripli apostrophos'), [12, 24, 38, 42, 30]);
  assert.deepEqual(pitches(1, 'papadic', 'ison oligon oligon oligon+tripli apostrophos'), [12, 22, 30, 42, 30]);
  // §60: πρώτος δίφωνος, Δι -2. There Γα is not raised.
  assert.deepEqual(pitches(1, 'sticheraric', 'ison+tripli oligon apostrophos', 'ga'), [30, 38, 30]);
  // §68, §76
  assert.deepEqual(pitches(2, 'sticheraric', 'ison oligon oligon apostrophos apostrophos', 'vou'), [22, 34, 42, 30, 22]);
  assert.deepEqual(pitches(3, 'sticheraric', 'ison apostrophos oligon'), [30, 26, 30]);
  // §83
  assert.deepEqual(pitches(4, 'heirmologic', 'ison apostrophos oligon'), [22, 18, 22]);
  assert.deepEqual(pitches(4, 'heirmologic', 'ison oligon apostrophos', 'ke'), [54, 62, 54]);
  assert.deepEqual(pitches(4, 'papadic', 'ison oligon apostrophos'), [42, 56, 42]);
  assert.deepEqual(pitches(4, 'papadic', 'ison oligon oligon+tripli'), [42, 58, 64]);
  // §91: Ζω -3 in descent only when the melody does not pass it.
  assert.deepEqual(pitches(5, 'sticheraric', 'ison oligon apostrophos', 'ke'), [54, 58, 54]);
  assert.deepEqual(pitches(5, 'sticheraric', 'ison oligon oligon apostrophos', 'ke'), [54, 64, 72, 64]);
  // §99: with Δι dominant, Γα-Δι is one τμήμα.
  assert.deepEqual(pitches(6, 'sticheraric', 'ison+dipli apostrophos oligon apostrophos apostrophos', 'di'), [42, 40, 42, 38, 18]);
  // §107
  assert.deepEqual(pitches(7, 'sticheraric', 'ison apostrophos oligon oligon oligon oligon'), [30, 26, 30, 42, 56, 60]);
  assert.deepEqual(pitches(7, 'papadic', 'ison oligon apostrophos', 'ga'), [36, 42, 30]);
  assert.deepEqual(pitches(7, 'papadic', 'ison oligon', 'ke'), [60, 64]);
  // §114
  assert.deepEqual(pitches(8, 'sticheraric', 'ison oligon oligon oligon oligon oligon oligon oligon'),
    [0, 16, 24, 34, 42, 54, 68, 72]);
  assert.deepEqual(pitches(8, 'sticheraric', 'ison apostrophos apostrophos', 'vou'), [22, 14, 0]);
});

test('attractions look past repeated notes and can be switched off', () => {
  assert.deepEqual(pitches(8, 'sticheraric', 'ison ison oligon', 'ga'), [34, 34, 42]);
  const score = parseScore('mode: 8\nstyle: sticheraric\ntempo: 60\n---\nison oligon oligon');
  assert.deepEqual(perform(score, { attractions: false }).melody.map((n) => n.moria), [0, 12, 22]);
});

test('a written δίεσις or ύφεσις replaces the automatic attraction, for its own note only', () => {
  assert.deepEqual(pitches(8, 'sticheraric', 'ison oligon+diesis6 oligon+yfesi4 oligon'), [0, 18, 18, 30]);
});

test('transposed bases keep the intervals of the name they take', () => {
  // §91: πλ. Α΄ ειρμολογικός from Κε moves as if from Πα.
  const fromKe = pitches(5, 'heirmologic', 'ison oligon oligon oligon oligon');
  assert.deepEqual(fromKe.map((m) => m - 54), [0, 10, 18, 30, 42]);
  // p. 53 note 1: Γ΄ παπαδικός from Γα moves as πλ. Δ΄ from Νη, attractions included.
  const third = pitches(3, 'papadic', 'ison oligon oligon oligon oligon');
  assert.deepEqual(third.map((m) => m - 30), pitches(8, 'papadic', 'ison oligon oligon oligon oligon'));
});

test('a φθορά keeps the pitch, renames the note and changes the intervals until released (§120)', () => {
  // Hard chromatic tetrachord set on Δι: 6 20 4 above it.
  const notes = run(8, 'sticheraric', 'ison+@hard:pa oligon oligon oligon [di] apostrophos+@home apostrophos', 'di');
  assert.deepEqual(notes.map((n) => n.moria), [42, 48, 68, 72, 64, 54]);
  assert.deepEqual(notes.map((n) => n.name), ['pa', 'vou', 'ga', 'di', 'zo', 'ke']);
});

test('a φθορά on a neume of several notes stands on the one whose name it carries', () => {
  const names = (neumes: string, start: string, mode = 6) => {
    const { melody, stations } = perform(parseScore(`mode: ${mode}\nstyle: papadic\ntempo: 60\nstart: ${start}\n---\n${neumes}`));
    return [melody.map(({ moria }) => moria), stations.at(-1)!.called];
  };
  // Δι of the hard scale, then Κε and Ζω: the φθορά of Κε is for the first of the two, and Ζω stands where it does after Κε.
  assert.deepEqual(names('ison oligon-kentimata+@diatonic:ke [zo]', 'di'), names('ison oligon+@diatonic:ke kentimata [zo]', 'di'));
  // No other note can be meant than the last.
  assert.deepEqual(names('oligon-kentimata+@hard:di [di]', 'vou', 8), names('oligon kentimata+@hard:di [di]', 'vou', 8));
  // Named by the φθορά before it: Κε is Πα already, and so Νη' a third above is Γα.
  assert.deepEqual(names('ison+@hard:pa oligon-kentimata+@hard:ga', 'ke'), names('ison+@hard:pa oligon kentimata+@hard:ga', 'ke'));
  // A new name comes from a fourth or a fifth away: Νη as Δι, not Ζω.
  assert.deepEqual(names('ison yporroi+@hard:di', 'pa'), names('ison apostrophos+@hard:di apostrophos', 'pa'));
});

test('χρόες reproduce the diagrams on p. 63', () => {
  const down = 'apostrophos apostrophos apostrophos apostrophos';
  assert.deepEqual(pitches(8, 'sticheraric', `ison+@zygos ${down}`, 'di'), [42, 38, 22, 18, 0]);
  assert.deepEqual(pitches(8, 'sticheraric', `ison+@kliton ${down}`, 'di'), [42, 38, 26, 12, 0]);
  assert.deepEqual(pitches(8, 'sticheraric', 'ison+@spathi oligon elafron', 'ke'), [54, 58, 50]);
});

test('the ίσον holds the base unless the score moves it', () => {
  const score = parseScore('mode: 1\nstyle: sticheraric\ntempo: 60\n---\nison oligon [ison:di] oligon oligon+klasma');
  assert.deepEqual(perform(score).ison, [
    { name: 'pa', moria: 12, startBeat: 0, beats: 2 },
    { name: 'di', moria: 42, startBeat: 2, beats: 3 },
  ]);
});

test('every mode has a style table and every score in scores/ plays to its last μαρτυρία', () => {
  for (let mode = 1; mode <= 8; mode++) assert.equal(Object.keys(modes[mode]).length, 3);
  const dir = new URL('../scores/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const score = parseScore(readFileSync(new URL(file, dir), 'utf8'));
    const played = perform(score);
    const last = played.melody.at(-1)!;
    assert.equal(last.startBeat + last.beats, played.beats, file);
    assert.equal(last.moria, played.ison.at(-1)!.moria, `${file} ends on its ίσον`);
  }
});

test('a φθορά that gives a note its own name back puts it in its place, however far the ones before it led', () => {
  const pitches = (mode: number, start: string, neumes: string) => perform(parseScore(`mode: ${mode}\nstyle: papadic\ntempo: 60\nstart: ${start}\n---\n${neumes}`)).melody.map(({ moria }) => moria);
  // Πα' named Δι in the hard chromatic brings Νη' to 80; the φθορά of Γα there is the way out, to 72.
  assert.deepEqual(pitches(1, "pa'", 'ison+@hard:di apostrophos ison+@diatonic:ga apostrophos'), [84, 80, 72, 64]);
  // The enharmonic φθορά on Ζω lowers it and leaves Κε where it is.
  assert.deepEqual(pitches(1, 'ke', 'ison oligon+@enharmonic:zo apostrophos'), [54, 60, 54]);
  assert.deepEqual(pitches(1, 'ke', 'ison oligon+@enharmonic:zo ison+@diatonic:zo'), [54, 60, 64]);
});

test('the drone sings along where the score says so, and comes back to its place after a chromatic passage', () => {
  const drone = (neumes: string) => perform(parseScore(`mode: 1\nstyle: papadic\ntempo: 60\n---\n${neumes}`)).ison.map(({ name, moria, startBeat }) => `${name} ${moria} ${startBeat}`);
  assert.deepEqual(drone('ison [ison:melody] oligon oligon [ison:pa] apostrophos apostrophos'), ['pa 12 0', 'vou 22 1', 'ga 30 2', 'pa 12 3']);
  assert.deepEqual(drone('oligon oligon oligon+@hard:di [ison:vou] ison ison ison+@diatonic:di'), ['pa 12 0', 'vou 18 3', 'vou 22 5']);
});

test('a drone that sings along goes with the έλξεις of the melody', () => {
  const text = readFileSync(new URL('../scores/mode2-dynamis.txt', import.meta.url), 'utf8');
  for (const options of [{}, { attractions: false }]) {
    const { melody, ison } = perform(parseScore(text.replace(/\[ison:[a-z,']+\] /g, '').replace('---\n', '---\n[ison:melody] ')), options);
    assert.equal(melody.some(({ attraction }) => attraction), !('attractions' in options));
    for (const { name, startBeat, moria } of melody) assert.equal(ison.findLast((held) => held.startBeat <= startBeat)!.moria, moria, `${name} at ${startBeat}`);
  }
});

test('a new verse brings the drone home with the melody', () => {
  const { ison } = perform(parseScore('mode: 1\nstyle: papadic\ntempo: 60\n---\noligon oligon oligon+@hard:di [ison:vou] ison ison [verse:pa] ison ison'));
  assert.deepEqual(ison.map(({ name, moria, startBeat }) => `${name} ${moria} ${startBeat}`), ['pa 12 0', 'vou 18 3', 'vou 22 5']);
});

test('a verse begins on the note it names, in the scale of its ἦχος', () => {
  const { melody } = perform(parseScore("mode: 1\nstyle: heirmologic\ntempo: 60\n---\nison oligon oligon oligon+@hard:di apostrophos [verse:pa] ison oligon oligon"), { attractions: false });
  assert.deepEqual(melody.slice(-3).map(({ name, moria }) => `${name} ${moria}`), ['pa 12', 'vou 22', 'ga 30']);
});

test('a δίεσις below two notes is for the lower one', () => {
  const pitches = perform(parseScore('mode: 8\nstyle: papadic\ntempo: 60\nstart: ke,\n---\nison kentimata-oligon+diesis2 apostrophos-kentimata+diesis2'), { attractions: false }).melody.map(({ moria }) => moria);
  assert.deepEqual(pitches, [-18, -6, 0, -6, 0]);
});

test('a φθορά brings the έλξεις of the ἦχος it leads to (§118-119), and takes them away again', () => {
  const moved = (mode: number, style: string, neumes: string, start = '') => perform(parseScore(`mode: ${mode}\nstyle: ${style}\ntempo: 60\n${start && `start: ${start}\n`}---\n${neumes}`))
    .melody.map(({ name, attraction }) => (attraction ? `${name}${attraction}` : name));
  // §111 with §114: πλ. Δ΄ on Γα keeps its own έλξεις, by the names the φθορά gives.
  assert.deepEqual(moved(8, 'heirmologic', 'ison+@diatonic:ni oligon oligon oligon oligon', 'ga'), ['ni', 'pa4', 'vou2', 'ga4', 'di']);
  // §68: the φθορά of Β΄ raises Γα on the way to Δι; in the εἱρμολογικόν it is that of πλ. Β΄ (§67 note 1, §99).
  assert.deepEqual(moved(1, 'sticheraric', 'ison oligon+@soft:vou oligon oligon'), ['pa', 'vou', 'ga4', 'di']);
  assert.deepEqual(moved(4, 'heirmologic', 'ison+@soft:vou oligon oligon+klasma'), ['vou', 'ga2', 'di']);
  // §76: the φθορά of Γ΄ raises Βου on the way to Γα.
  assert.deepEqual(moved(1, 'sticheraric', 'ison oligon oligon+@enharmonic:ga apostrophos oligon'), ['pa', 'vou2', 'ga', 'vou2', 'ga']);
  assert.deepEqual(moved(1, 'heirmologic', 'ison oligon+@soft:vou oligon oligon apostrophos apostrophos+@home oligon oligon'), ['pa', 'vou', 'ga', 'di', 'ga', 'vou2', 'ga8', 'di']);
  // A χρόα says itself where the notes around it stand, and what is written on a note goes before any rule.
  assert.deepEqual(moved(2, 'sticheraric', 'ison+@zygos apostrophos oligon'), ['di', 'ga', 'di']);
  assert.deepEqual(moved(8, 'sticheraric', 'ison oligon+diesis2 oligon'), ['ni', 'pa', 'vou']);
});

test('in the εἱρμολογικόν of πλ. Α΄ a cadence on Πα lowers Ζω (§91)', () => {
  const zo = (neumes: string) => perform(parseScore(`mode: 5\nstyle: heirmologic\ntempo: 60\n---\n${neumes}`)).melody[1];
  assert.equal(zo('ison oligon apostrophos apostrophos apostrophos apostrophos apostrophos [pa]').attraction, -6);
  assert.equal(zo('ison oligon apostrophos [ke]').attraction, 0);
});

test('signs of quality follow §29-33: force on the note, dying away after a ψηφιστόν, and joined notes', () => {
  const sung = (neumes: string, qualities = true) =>
    perform(parseScore(`mode: 1\nstyle: sticheraric\ntempo: 60\n---\n${neumes}`), { qualities }).melody;
  const force = (neumes: string) => sung(neumes).map((n) => n.force);
  assert.deepEqual(force('ison oligon+psifiston apostrophos apostrophos ison ison'), [0, 4, 3, 2, 1, 0]);
  assert.deepEqual(force('ison ison-kentimata+vareia ison'), [0, 4, 0, 0]); // the note right after the βαρεία
  assert.equal(sung('ison oligon+apli+antikenoma apostrophos')[2].joined, true);
  assert.equal(sung('ison oligon+antikenoma apostrophos')[2].joined, undefined);
  assert.deepEqual(sung('ison+omalon')[0].wave, { touches: 2, moria: 8 }); // Βου is 10 above Πα, touched 2 flatter
  assert.ok(sung('ison+omalon oligon+psifiston+eteron ison', false).every((n) => !n.force && !n.wave && !n.joined));
});
