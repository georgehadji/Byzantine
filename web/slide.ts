// How a panel comes and goes: up from the lower edge and down the same way. A finger on its heading takes it along.
import { THROWN, speedOf, stretched, thrownTo } from '../src/motion.ts';
import type { Trace } from '../src/motion.ts';
import { glide, isCalm } from './glide.ts';

const FADE_MS = 120;

export interface Slide {
  /** Shows the panel. `still` is for one that was there before. */
  enter: (still?: boolean) => void;
  /** Closes the panel. What is under it answers at once, while the panel is still on its way out. */
  leave: () => void;
}

export function slideOf(panel: HTMLDialogElement): Slide {
  /** The way from its place to below the edge. */
  let room = innerHeight, shade: Animation | undefined;
  const way = glide((at) => {
    panel.style.transform = at ? `translateY(${at}px)` : '';
    if (shade) shade.currentTime = 1000 * Math.min(1, Math.max(0, 1 - at / room));
  });
  const measure = () => { room = Math.max(1, innerHeight - (panel.getBoundingClientRect().top - way.at())); };
  /** The dark behind the panel follows it. It is an animation that never runs by itself, because it has no style of its own. */
  const darken = () => {
    shade?.cancel();
    shade = panel.animate({ opacity: [0, 1] }, { duration: 1000, fill: 'both', pseudoElement: '::backdrop' });
    shade.pause();
  };
  const fade = (from: number, to: number) => {
    const all = [undefined, '::backdrop'].map((pseudoElement) => panel.animate({ opacity: [from, to] }, { duration: FADE_MS, fill: 'forwards', pseudoElement }));
    return all[0].finished.finally(() => all.forEach((one) => one.cancel()));
  };

  /** Once closed, a panel goes on being drawn as a popover, which no finger and no screen reader meets. */
  const gone = () => {
    if (!panel.popover) return;
    if (panel.matches(':popover-open')) panel.hidePopover();
    panel.removeAttribute('popover');
    panel.inert = false;
    shade?.cancel();
    shade = undefined;
    way.hold(0);
  };
  function leave(speed = 0) {
    if (!panel.open) return;
    measure();
    const { scrollTop } = panel;
    panel.close();
    if (!panel.showPopover) { way.hold(0); return; } // an old browser: it is gone at once
    panel.inert = true;
    panel.popover = 'manual';
    panel.showPopover();
    panel.scrollTop = scrollTop;
    if (isCalm()) { void fade(1, 0).finally(() => { if (!panel.open) gone(); }); return; }
    darken();
    way.to(room, { speed, then: gone });
  }

  const enter = (still = false) => {
    const from = panel.popover ? way.at() : undefined; // it was on its way out and turns back
    gone();
    panel.showModal();
    measure();
    if (still) return;
    if (isCalm()) { void fade(0, 1).catch(() => undefined); return; }
    darken();
    way.hold(from ?? room);
    way.to(0);
  };

  const head = panel.classList.contains('whole') ? null : panel.querySelector<HTMLElement>('.head'); // a page is not a sheet
  let grab: { id: number; y: number; from: number; trace: Trace[] } | undefined;
  head?.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button || (event.target as Element).closest('button')) return;
    way.hold(); // also in the middle of its way
    measure();
    if (!shade) darken();
    head.setPointerCapture(event.pointerId);
    grab = { id: event.pointerId, y: event.clientY, from: way.at(), trace: [{ at: way.at(), ms: event.timeStamp }] };
  });
  head?.addEventListener('pointermove', ({ pointerId, clientY, timeStamp }) => {
    if (pointerId !== grab?.id) return;
    const at = grab.from + clientY - grab.y;
    way.hold(at < 0 ? -stretched(-at, room) : at);
    grab.trace.push({ at: way.at(), ms: timeStamp });
  });
  for (const end of ['pointerup', 'pointercancel'] as const) {
    head?.addEventListener(end, ({ pointerId, timeStamp }) => {
      if (pointerId !== grab?.id) return;
      const moved = grab.trace.length > 1, speed = end === 'pointerup' ? speedOf(grab.trace, timeStamp) : 0;
      grab = undefined;
      if (moved && thrownTo({ at: way.at(), speed }) > room / 3) leave(speed);
      else if (isCalm()) way.hold(0);
      else way.to(0, { speed, spring: speed ? THROWN : undefined });
    });
  }
  return { enter, leave: () => leave() };
}
