// Puts the single signs of a line together into neumes: what stands over, under or beside what.
// The names are those of src/neumes.ts; the values of the compounds are the Committee's (§14-19).
import type { Sign } from './signs.ts';

/** A neume or μαρτυρία as read, not yet placed in an ἦχος. */
export interface ReadItem {
  kind: 'neume' | 'martyria';
  /** A name from GROUPS, a rest, or the note of a μαρτυρία without its register. */
  name: string;
  /** Signs of src/neumes.ts; a φθορά as the reader names it, such as `ph-soft-di`. */
  signs: string[];
  /** From where to where it stands in the line, in widths of an ὀλίγον. */
  from: number;
  to: number;
  /** The least sure of its signs, 0 to 1. */
  sure: number;
  /** Signs that were seen but have no place here. */
  loose?: string[];
}

/** Half the usual width of each sign that can carry others. */
const HALF: Record<string, number> = {
  ison: 0.5, oligon: 0.5, petasti: 0.41, apostrophos: 0.2, elafron: 0.4, chamili: 0.37, yporroi: 0.12, kentimata: 0.22, stavros: 0.12, vareia: 0.17,
};
/** Signs that carry a note by themselves. */
const BODIES = ['ison', 'oligon', 'petasti', 'apostrophos', 'elafron', 'chamili', 'yporroi', 'kentimata'];
/** Signs that an ὀλίγον or a πεταστή holds up. */
const HELD = ['ison', 'apostrophos', 'elafron', 'yporroi', 'chamili'];
/** Quality signs that begin under one neume and reach to the next. */
const REACHING = ['omalon', 'eteron', 'antikenoma'];
const NEAR = 0.1;

interface Group { main: Sign; parts: Sign[]; from: number; to: number; vareia?: Sign; marks: Sign[]; name: string; loose: string[] }

const at = (s: Sign) => ({ from: s.x - (HALF[s.name] ?? 0.12), to: s.x + (HALF[s.name] ?? 0.12) });

export function layOut(all: Sign[]): ReadItem[] {
  const left = new Set(all);
  const take = (test: (s: Sign) => boolean) => {
    const taken = [...left].filter(test);
    for (const s of taken) left.delete(s);
    return taken;
  };

  const letters = take((s) => s.name.startsWith('m-'));
  // The two dots between the letter and the sign of a μαρτυρία lengthen nothing.
  for (const m of letters) take((s) => /^dots?3?$/.test(s.name) && Math.abs(s.x - m.x) < 0.3 && s.y > m.y - 0.1);

  const groups: Group[] = [];
  const add = (main: Sign, parts: Sign[] = []) => {
    const places = [main, ...parts].map(at);
    groups.push({ main, parts, marks: [], name: '', loose: [], from: Math.min(...places.map((p) => p.from)), to: Math.max(...places.map((p) => p.to)) });
  };

  // An ὀλίγον over a πεταστή is part of it, so the πεταστές come first.
  for (const kind of ['petasti', 'oligon']) {
    for (const main of take((s) => s.name === kind)) {
      if (kind === 'oligon' && groups.some((g) => g.parts.includes(main))) continue;
      const long = kind === 'oligon' ? 0.62 : 0.45; // under two signs the ὀλίγον is longer
      const over = (s: Sign, reach = long) => Math.abs(s.x - main.x) < reach && main.y - s.y > NEAR && main.y - s.y < 0.62;
      // An ἀπόστροφος past the middle comes after it: the end of the line may rise where the page curls.
      const held = take((s) => (HELD.includes(s.name) && over(s) && !(s.name === 'apostrophos' && s.x - main.x > 0.35)) || (kind === 'petasti' && s.name === 'oligon' && over(s, 0.3)));
      // The ἀπόστροφος of a συνεχές ἐλαφρόν reaches out to the left of the ὀλίγον that holds the two.
      const elafron = held.find((s) => s.name === 'elafron');
      if (elafron && !held.some((s) => s.name === 'apostrophos')) {
        held.push(...take((s) => s.name === 'apostrophos' && elafron.x - s.x > 0.3 && elafron.x - s.x < 0.74 && Math.abs(s.y - elafron.y) < 0.2));
      }
      const small = take((s) => (s.name === 'kentimata' || s.name === 'kentima' || s.name === 'ypsili') && (over(s, long + 0.05)
        || (s.name !== 'ypsili' && s.y - main.y > NEAR && s.y - main.y < 0.35 && Math.abs(s.x - main.x) < 0.6)
        || (s.name === 'kentima' && Math.abs(s.y - main.y) <= NEAR && s.x > main.x && s.x - main.x < 0.8)));
      add(main, [...held, ...small]);
    }
  }
  // An ἀπόστροφος drawn into an ἐλαφρόν belongs to it, however near another one stands before them.
  for (const main of take((s) => s.name === 'elafron' && Math.abs(s.y) < 0.55)) {
    const inside = [...left].filter((s) => s.name === 'apostrophos' && Math.abs(s.x - main.x) < 0.26 && Math.abs(s.y - main.y) < 0.3);
    for (const s of inside) left.delete(s);
    add(main, inside.slice(0, 1));
  }
  for (const main of take((s) => BODIES.includes(s.name) && Math.abs(s.y) < 0.55)) {
    // Signs drawn as one: ἐλαφρόν with an ἀπόστροφος before or in it, χαμηλή with either under it, two joined ἀπόστροφοι.
    const partner = groups.find(({ main: a, parts }) => !parts.length && joined(a, main));
    if (partner) {
      const { from, to } = at(main);
      partner.parts.push(main);
      partner.from = Math.min(partner.from, from);
      partner.to = Math.max(partner.to, to);
    } else add(main);
  }
  for (const main of take((s) => s.name === 'stavros')) add(main);

  // The μαρτυρία's letter stands lower than the neumes and between them.
  groups.sort((a, b) => a.main.x - b.main.x);
  for (const g of groups) g.name = nameOf(g);

  const alone: Group[] = [];
  for (const bar of take((s) => s.name === 'vareia')) {
    // Dots right under a neume lengthen that one, however near the βαρεῖα stands before it.
    const dots = take((s) => /^dots?3?$/.test(s.name) && s.x - bar.x > -0.05 && s.x - bar.x < 0.42 && s.y < 0.2
      && !groups.some((g) => s.x > g.from && s.x < g.to && s.y - g.main.y > 0.1 && s.y - g.main.y < 0.45));
    const next = groups.find((g) => g.main.x > bar.x);
    if (dots.length) {
      const beats = dots.reduce((sum, d) => sum + beatsOf(d), 0);
      alone.push({ main: bar, parts: dots, marks: [], loose: [], name: `rest${Math.min(beats, 9)}`, ...at(bar) });
    } else if (next && next.from - bar.x < 0.9 && !next.vareia) next.vareia = bar;
  }
  groups.push(...alone);

  const nearest = (x: number, among = groups) => {
    let best: Group | undefined, least = 0.45;
    for (const g of among) {
      const off = x < g.from ? g.from - x : x > g.to ? x - g.to : 0;
      const score = off + 0.05 * Math.abs(x - (g.from + g.to) / 2);
      if (score < least) { least = score; best = g; }
    }
    return best;
  };
  // A dot beside a γοργόν belongs to it; the others lengthen the neume over them.
  const gorga = [...left].filter((s) => s.name.endsWith('gorgon'));
  const dotted = new Map<Sign, string>();
  for (const dot of [...left].filter((s) => s.name === 'dot')) {
    const sign = gorga.find((g) => !dotted.has(g) && Math.abs(dot.y - g.y) < 0.16 && Math.abs(dot.x - g.x) < (g.name === 'gorgon' ? 0.3 : 0.42));
    if (!sign) continue;
    const side = dot.x - sign.x;
    dotted.set(sign, side < -0.1 ? 'dot-left' : side > 0.12 || sign.name === 'gorgon' ? 'dot-right' : 'dot-above');
    left.delete(dot);
  }
  for (const mark of left) {
    // The letter of the ἴσον stands over the neume where it begins, so one lower down is something else.
    if (mark.name.startsWith('drone-') && mark.y > -0.2) continue;
    // Lengthening dots stand well under the middle of their neume. Dirt does not.
    if (beatsOf(mark) && (mark.y < 0.1 || mark.sure < 0.5)) continue;
    // Pieces of the words above and below look like small neumes.
    if ([...BODIES, 'kentima', 'ypsili'].includes(mark.name) && (mark.y < -0.6 || mark.y > 0.4 || mark.sure < 0.5)) continue;
    const group = nearest(REACHING.includes(mark.name) ? mark.x - (mark.name === 'antikenoma' ? 0.05 : 0.35) : mark.x);
    if (group) group.marks.push(mark);
  }

  // A note is lengthened by one sign. A second one beside it is dirt or the end of another sign.
  for (const g of groups) {
    const long = g.marks.filter((m) => m.name === 'klasma' || beatsOf(m)).sort((a, b) => b.sure - a.sure);
    g.marks = g.marks.filter((m) => !long.slice(1).includes(m));
  }

  const neumes = groups.map((g): ReadItem => {
    const signs: string[] = [];
    if (g.vareia) signs.push('vareia');
    const loose = [...g.loose];
    for (const mark of g.marks) {
      const name = nameOfMark(mark, dotted);
      if (name && !signs.includes(name)) signs.push(name);
      else if (!name) loose.push(mark.name);
    }
    const parts = [g.main, ...g.parts, ...g.marks, ...(g.vareia ? [g.vareia] : [])];
    return {
      kind: 'neume', name: g.name, signs, from: g.vareia ? at(g.vareia).from : g.from, to: g.to,
      sure: Math.min(...parts.map((s) => s.sure)), ...(loose.length ? { loose } : {}),
    };
  });
  const stations = letters.map((m): ReadItem => ({ kind: 'martyria', name: m.name.slice(2), signs: [], ...at(m), sure: m.sure }));
  return [...neumes, ...stations].sort((a, b) => a.from + a.to - b.from - b.to);
}

function joined(a: Sign, b: Sign): boolean {
  const pair = [a.name, b.name].sort().join(' ');
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
  if (pair === 'apostrophos elafron') return (a.name === 'apostrophos' ? b.x - a.x : a.x - b.x) > -0.2 && dx < 0.74;
  if (pair === 'apostrophos apostrophos') return dy > 0.15 && dx < 0.45;
  if (pair === 'apostrophos chamili' || pair === 'chamili elafron') return dy > 0.12 && dx < 0.45;
  return pair === 'chamili chamili' && dy > 0.2 && dx < 0.4;
}

function nameOf({ main, parts, loose }: Group): string {
  const has = (name: string) => parts.filter((s) => s.name === name);
  const [ison, apostrophos, elafron, chamili, yporroi] = HELD_ORDER.map((n) => has(n)[0]);
  const descent = [chamili && 'chamili', elafron && 'elafron', apostrophos && 'apostrophos'].filter(Boolean).join('-');
  const together = (first: Sign, second: Sign) => second.x - first.x > 0.3;
  if (main.name === 'oligon' || main.name === 'petasti') {
    const above = has('kentimata').filter((s) => s.y < main.y), below = has('kentimata').filter((s) => s.y >= main.y);
    const top = ison ? 'ison' : elafron && apostrophos && together(apostrophos, elafron) ? 'synecheia-elafron' : descent || (yporroi ? 'yporroi' : '');
    const kentima = has('kentima')[0], ypsiles = has('ypsili');
    let leap = '';
    if (ypsiles.length > 1) leap = 'ypsili-ypsili';
    else if (ypsiles.length && kentima) leap = Math.abs(kentima.x - ypsiles[0].x) < 0.2 ? 'kentima-ypsili-above' : 'kentima-ypsili-right';
    else if (ypsiles.length) leap = ypsiles[0].x < main.x ? 'ypsili-left' : 'ypsili-right';
    else if (kentima) leap = kentima.y < main.y - NEAR || main.name === 'petasti' ? 'kentima-above' : 'kentima';
    if (main.name === 'petasti') {
      if (above.length + below.length) loose.push('kentimata');
      return leap ? `petasti-${leap}` : has('oligon').length ? 'petasti-oligon' : top ? `petasti-${top}` : 'petasti';
    }
    if (below.length) return 'kentimata-oligon';
    if (above.length) return `${top || (leap ? `oligon-${leap}` : 'oligon')}-kentimata`;
    return leap ? `oligon-${leap}` : top || 'oligon';
  }
  const names = [main.name, ...parts.map((s) => s.name)];
  if (names.length === 1) return main.name;
  const both = names.sort().join(' ');
  if (both === 'apostrophos elafron') {
    const [a, b] = main.name === 'apostrophos' ? [main, parts[0]] : [parts[0], main];
    return together(a, b) ? 'synecheia-elafron' : 'elafron-apostrophos';
  }
  return { 'apostrophos apostrophos': 'apostrophos-syndesmos', 'apostrophos chamili': 'chamili-apostrophos', 'chamili elafron': 'chamili-elafron', 'chamili chamili': 'chamili-chamili' }[both] ?? main.name;
}
const HELD_ORDER = ['ison', 'apostrophos', 'elafron', 'chamili', 'yporroi'];

const beatsOf = (dot: Sign) => ({ dot: 1, dots: 2, dots3: 3 })[dot.name] ?? 0;

/** The name the score uses for a sign over or under a neume. */
function nameOfMark(mark: Sign, dotted: Map<Sign, string>): string | undefined {
  const beats = beatsOf(mark);
  if (beats) return ['apli', 'dipli', 'tripli'][beats - 1];
  const dot = dotted.get(mark);
  if (dot && mark.name !== 'trigorgon') return `${mark.name}-${mark.name === 'gorgon' && dot === 'dot-above' ? 'dot-right' : dot}`;
  if (['kentima', 'kentimata', 'ypsili', ...BODIES].includes(mark.name)) return undefined;
  return mark.name;
}
