// The panel about one sign: what it means, to play from it, and to repeat from it or up to it. Its arrows go from sign to
// sign, so that whoever cannot press long on a small neume, or uses keys or a screen reader, reaches every one.
import type { Performance } from '../src/engine.ts';
import type { Cell } from '../src/page.ts';
import type { Move } from '../src/place.ts';
import { $, drawingOf, el, placeDrawing } from './draw.ts';
import { explain } from './explain.ts';
import { closePanel, openPanel } from './panel.ts';

interface Host {
  play: (note: number) => void;
  repeat: (move: Move) => void;
}

export function openSign(signs: readonly Cell[], at: number, played: Performance, host: Host) {
  const sign = signs[at], { title, lines } = explain(sign, played);
  $('sign-title').textContent = title;
  // The heading is read when the panel opens, and with the rest when the arrows change it.
  $('sign-text').replaceChildren(el('p', 'hidden', $<HTMLDialogElement>('sign').open ? `${title}.` : ''), ...lines.map((line) => el('p', '', line)));
  const drawing = drawingOf(sign), picture = $<SVGElement>('sign-picture');
  picture.setAttribute('width', `${drawing.width}em`);
  picture.setAttribute('height', '1.95em');
  picture.replaceChildren();
  placeDrawing(picture, drawing, 0, 1.95, 1, 'em');
  for (const [id, to] of [['sign-back', at - 1], ['sign-on', at + 1]] as const) {
    $<HTMLButtonElement>(id).disabled = !signs[to];
    $(id).onclick = () => openSign(signs, to, played, host);
  }
  const notes = sign.kind === 'neume' && sign.count ? { first: sign.first, last: sign.first + sign.count - 1 } : undefined;
  $('sign-stretch').hidden = !notes;
  const offer = (id: string, use?: () => void) => {
    $(id).onclick = use ? () => { closePanel('sign'); use(); } : null;
  };
  offer('play-here', notes && (() => host.play(notes.first)));
  offer('from-here', notes && (() => host.repeat({ to: 'repeat', since: notes.first })));
  offer('to-here', notes && (() => host.repeat({ to: 'repeat', until: notes.last })));
  openPanel('sign');
}
