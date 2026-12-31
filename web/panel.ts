// Panels that open over the page. The phone's back button closes the uppermost, as it leaves any other screen.
import { $ } from './draw.ts';
import { slideOf } from './slide.ts';

const opened: HTMLDialogElement[] = [];
const slides = new Map([...document.querySelectorAll('dialog')].map((panel) => [panel, slideOf(panel)]));
const place = (depth: number) => `panel:${depth}`;

/** `again` opens a panel that was open before the page was loaded anew; its place in the history is still there. */
export function openPanel(id: string, again = false) {
  const panel = $<HTMLDialogElement>(id);
  if (panel.open) return;
  slides.get(panel)!.enter(again);
  panel.scrollTop = 0;
  opened.push(panel);
  if (!again || history.state !== place(opened.length)) history.pushState(place(opened.length), '');
}
/** Closes the panel, and those that were opened over it. */
export function closePanel(id: string) {
  const under = opened.indexOf($<HTMLDialogElement>(id));
  if (under < 0) return;
  const isLast = history.state === place(opened.length), closing = opened.splice(under);
  for (const panel of closing.toReversed()) slides.get(panel)!.leave();
  if (isLast) history.go(-closing.length); // in one step: a second one would start before the first has arrived
}

/** Closes the panel because another screen takes its place, and its place in the history. */
export function giveWay() {
  for (const panel of opened.splice(0)) panel.close();
}

for (const [panel, { leave }] of slides) {
  panel.querySelector('.close')!.addEventListener('click', leave);
  panel.addEventListener('cancel', (event) => { // the key Escape
    if (event.target !== panel) return; // no photo was chosen
    event.preventDefault();
    leave();
  });
  // A tap beside the panel closes it.
  panel.addEventListener('click', (event) => {
    if (event.target !== panel) return;
    const { left, right, top, bottom } = panel.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (x < left || x > right || y < top || y > bottom) leave();
  });
  panel.addEventListener('close', () => {
    const at = opened.indexOf(panel);
    if (at < 0) return;
    const isLast = history.state === place(opened.length);
    opened.splice(at, 1); // alone: another may have been opened while this one was leaving
    if (isLast) history.back();
  });
}
addEventListener('popstate', () => {
  const left = Number(/^panel:(\d+)$/.exec(String(history.state))?.[1] ?? 0);
  for (const panel of opened.splice(left)) slides.get(panel)!.leave();
});
