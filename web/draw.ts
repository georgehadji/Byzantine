// Small drawing helpers shared by the screens.
import type { MartyriaCell, NeumeCell } from '../src/page.ts';
import { drawMartyria, drawNeume } from './ez.ts';
import type { Drawing } from './ez.ts';

export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;

/** An element with its text or its children. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...inside: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.append(...inside);
  return e;
}

const GREEK = /[\u0370-\u03ff\u1f00-\u1fff]/;
/** Writes a text that may be Greek in an app that speaks another language, so that a screen reader says it in Greek. */
export function write(e: HTMLElement, text: string) {
  e.textContent = text;
  if (GREEK.test(text) && document.documentElement.lang !== 'el') e.lang = 'el';
  else e.removeAttribute('lang');
  return e;
}

/** One of several choices, put into its group. */
export function radio(group: string, name: string, text: string, checked: boolean, choose: () => void) {
  const input = el('input');
  Object.assign(input, { type: 'radio', name, checked });
  input.addEventListener('change', choose);
  $(group).append(el('label', '', input, el('span', '', text)));
  return input;
}

export function svg(parent: Element, tag: string, attributes: Record<string, string | number>, text = '') {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  e.textContent = text;
  parent.append(e);
  return e;
}

export type Drawn = Pick<NeumeCell, 'kind' | 'name' | 'signs' | 'phthora' | 'attractions'> & { count?: number } | Pick<MartyriaCell, 'kind' | 'note' | 'called' | 'family'>;
export const drawingOf = (sign: Drawn): Drawing => (sign.kind === 'martyria' ? drawMartyria(sign) : drawNeume(sign));

/** Puts a drawing into an SVG. `size` is one em in units of the parent, or a length such as "1em". */
export function placeDrawing(parent: Element, { pieces }: Drawing, left: number, baseline: number, size: number, unit = '') {
  for (const { font, text, x, y, red } of pieces) {
    svg(parent, 'text', { ...(unit ? {} : { style: `font-size:${size}px` }), class: red ? 'red' : '', 'font-family': `EZ ${font}`, x: `${left + x * size}${unit}`, y: `${baseline - y * size}${unit}` }, text);
  }
}

/** What a line of neumes shows of the font, in ems over its baseline. A few high leaps reach into the white above, unless there is none. */
const LINE_TOP = 1.82, LINE_BOTTOM = 0.34;

/** A sign as it stands in a line of neumes, in the size of the text around it. With `whole` it has room for all of its height. */
export function inLine(sign: Drawn, whole = false) {
  const drawing = drawingOf(sign), top = whole ? Math.max(LINE_TOP, drawing.top) : LINE_TOP;
  const picture = svg(el('span'), 'svg', { class: 'signs', width: `${drawing.width}em`, height: `${top - LINE_BOTTOM}em` });
  placeDrawing(picture, drawing, 0, top, 1, 'em');
  picture.ariaHidden = 'true';
  return picture;
}
