// Finds melodies by words written in any way a singer may write them: with or without accents and breathings, with
// one ι for another, in capitals, or in Latin letters. Knows nothing of melodies; it is given texts.

const LETTERS: Record<string, string> = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r',
  σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'ph', χ: 'ch', ψ: 'ps', ω: 'o',
};
/** What sounds alike becomes alike, in this order. */
const ALIKE: [RegExp, string][] = [
  [/o[uy]/g, 'u'], [/ai/g, 'e'], [/[eoy]i/g, 'i'], [/([ae])[uyvf]/g, '$1v'],
  [/[ck]h/g, 'h'], [/th/g, 't'], [/ph/g, 'f'], [/g[gk]/g, 'g'], [/x/g, 'ks'],
  [/[cq]/g, 'k'], [/w/g, 'o'], [/b/g, 'v'], [/[yj]/g, 'i'], [/([a-z])\1+/g, '$1'],
];

/** A text as it sounds, in plain letters: «Κύριε, ἐκέκραξα» and "kyrie ekekraxa" are the same. */
export function soundOf(text: string): string {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return ALIKE.reduce((so, [from, to]) => so.replace(from, to), plain.replace(/[α-ως]/g, (letter) => LETTERS[letter] ?? letter));
}

export interface Findable {
  /** What it is called, in every language. */
  names: string[];
  /** What else tells of it, such as its ἦχος. */
  more: string[];
}

/**
 * Those in which every word asked for begins a word. First come the ones that have them all in the name, and among
 * equals the ones where more of the words are whole: "δ" is the fourth ἦχος before it is the beginning of δεύτερος.
 */
export function search<T extends Findable>(query: string, among: readonly T[]): T[] {
  const asked = soundOf(query).split(' ').filter(Boolean);
  if (!asked.length) return [];
  const wordsOf = (texts: string[]) => texts.flatMap((text) => soundOf(text).split(' '));
  return among.flatMap((one) => {
    const name = wordsOf(one.names), all = [...name, ...wordsOf(one.more)];
    const has = (words: string[]) => asked.every((word) => words.some((w) => w.startsWith(word)));
    if (!has(all)) return [];
    return [{ one, named: Number(has(name)), whole: asked.filter((word) => all.includes(word)).length }];
  }).sort((a, b) => b.named - a.named || b.whole - a.whole).map(({ one }) => one);
}

/** A list of what was used, the last first, without the same thing twice. */
export const withLatest = (list: readonly string[], latest: string, most: number) => [latest, ...list.filter((one) => one !== latest)].slice(0, most);
