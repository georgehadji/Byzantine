// The names of the neumes, for the labels of the correction screen and for screen readers.
import type { ReadItem } from '../src/reader/layout.ts';
import { noteText } from './draw.ts';
import { words } from './words.ts';

const { whole, parts, signs: signNames, martyria, phthora, rest: restOf, with: joined } = words.neumes;

/** A neume with its signs, or only the signs if it has no name. */
export function nameOf({ kind, name, signs }: Pick<ReadItem, 'kind' | 'name' | 'signs'>): string {
  if (kind === 'martyria') return martyria(noteText(name));
  const rest = /^rest([1-9])$/.exec(name);
  const main = rest ? restOf(Number(rest[1])) : whole[name] ?? name.split('-').map((part) => parts[part] ?? part).join(' ');
  const added = signs.map((sign) => signNames[sign] ?? phthora(noteText(sign.slice(3)))).join(', ');
  const text = [main, added].filter(Boolean).join(joined);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
