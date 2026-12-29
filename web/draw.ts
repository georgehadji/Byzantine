// Small drawing helpers shared by the screens.
import type { MartyriaCell, NeumeCell } from '../src/page.ts';
import type { Style } from '../src/notes.ts';
import { drawMartyria, drawNeume } from './ez.ts';
import type { Drawing } from './ez.ts';

export const MODE_NAMES = ['Α΄', 'Β΄', 'Γ΄', 'Δ΄', 'πλ. Α΄', 'πλ. Β΄', 'Βαρύς', 'πλ. Δ΄'];
export const STYLE_NAMES: Record<Style, string> = { sticheraric: 'στιχηραρικό', heirmologic: 'ειρμολογικό', papadic: 'παπαδικό' };
export const NOTES: Record<string, string> = { ni: 'Νη', pa: 'Πα', vou: 'Βου', ga: 'Γα', di: 'Δι', ke: 'Κε', zo: 'Ζω' };
export const greek = (name: string) => name.replace(/[a-z]+/, (n) => NOTES[n]).replaceAll("'", '΄').replace(',', '');

export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;

/** An element with its text or its children. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...inside: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.append(...inside);
  return e;
}

export function svg(parent: Element, tag: string, attributes: Record<string, string | number>, text = '') {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  e.textContent = text;
  parent.append(e);
  return e;
}

export type Drawn = Pick<NeumeCell, 'kind' | 'name' | 'signs' | 'phthora'> | Pick<MartyriaCell, 'kind' | 'note' | 'family'>;
export const drawingOf = (sign: Drawn): Drawing => (sign.kind === 'martyria' ? drawMartyria(sign) : drawNeume(sign));

/** Puts a drawing into an SVG. `size` is one em in units of the parent, or a length such as "1em". */
export function placeDrawing(parent: Element, { pieces }: Drawing, left: number, baseline: number, size: number, unit = '') {
  for (const { font, text, x, y, red } of pieces) {
    svg(parent, 'text', { ...(unit ? {} : { style: `font-size:${size}px` }), class: red ? 'red' : '', 'font-family': `EZ ${font}`, x: `${left + x * size}${unit}`, y: `${baseline - y * size}${unit}` }, text);
  }
}
