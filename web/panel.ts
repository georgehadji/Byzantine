// Panels that open over the page. The phone's back button closes the uppermost, as it leaves any other screen.
import { $ } from './draw.ts';

const opened: HTMLDialogElement[] = [];
const place = (depth: number) => `panel:${depth}`;

/** `again` opens a panel that was open before the page was loaded anew; its place in the history is still there. */
export function openPanel(id: string, again = false) {
  const panel = $<HTMLDialogElement>(id);
  if (panel.open) return;
  panel.showModal();
  panel.scrollTop = 0;
  opened.push(panel);
  if (!again || history.state !== place(opened.length)) history.pushState(place(opened.length), '');
}
export const closePanel = (id: string) => $<HTMLDialogElement>(id).close();

/** Closes the panel because another screen takes its place, and its place in the history. */
export function giveWay() {
  for (const panel of opened.splice(0)) panel.close();
}

for (const panel of document.querySelectorAll('dialog')) {
  panel.querySelector('.close')!.addEventListener('click', () => panel.close());
  // A tap beside the panel closes it.
  panel.addEventListener('click', (event) => {
    if (event.target !== panel) return;
    const { left, right, top, bottom } = panel.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (x < left || x > right || y < top || y > bottom) panel.close();
  });
  panel.addEventListener('close', () => {
    const depth = opened.indexOf(panel) + 1;
    if (!depth) return;
    opened.splice(depth - 1);
    if (history.state === place(depth)) history.back();
  });
}
addEventListener('popstate', () => {
  const left = Number(/^panel:(\d+)$/.exec(String(history.state))?.[1] ?? 0);
  for (const panel of opened.splice(left)) panel.close();
});
