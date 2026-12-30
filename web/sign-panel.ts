// The panel about one sign: what it means, and to repeat from it or up to it.
import type { Performance } from '../src/engine.ts';
import type { Cell } from '../src/page.ts';
import type { Move } from '../src/place.ts';
import { $, drawingOf, el, placeDrawing } from './draw.ts';
import { explain } from './explain.ts';
import { closePanel, openPanel } from './panel.ts';

export function openSign(sign: Cell, played: Performance, repeat: (move: Move) => void) {
  const { title, lines } = explain(sign, played);
  $('sign-title').textContent = title;
  $('sign-text').replaceChildren(...lines.map((line) => el('p', '', line)));
  const drawing = drawingOf(sign), picture = $<SVGElement>('sign-picture');
  picture.setAttribute('width', `${drawing.width}em`);
  picture.setAttribute('height', '1.95em');
  picture.replaceChildren();
  placeDrawing(picture, drawing, 0, 1.95, 1, 'em');
  const notes = sign.kind === 'neume' && sign.count ? { first: sign.first, last: sign.first + sign.count - 1 } : undefined;
  $('sign-stretch').hidden = !notes;
  const offer = (id: string, move?: Move) => {
    $(id).onclick = move ? () => { closePanel('sign'); repeat(move); } : null;
  };
  offer('from-here', notes && { to: 'repeat', since: notes.first });
  offer('to-here', notes && { to: 'repeat', until: notes.last });
  openPanel('sign');
}
