// What fingers do on a surface that also scrolls: tap, hold, and pull two fingers apart.
const HOLD_MS = 450;
/** A finger that moves further than this is scrolling. */
const STILL = 10;

export interface Gestures {
  tap: (target: Element) => void;
  /** Says whether there was anything to hold; if not, the finger may still tap. */
  hold: (target: Element) => boolean;
  /** Two fingers came down. `by` tells how far apart they are now, as a share of what it was. */
  pinch: () => { by: (share: number) => void; end: () => void };
}

export function onGestures(surface: HTMLElement, { tap, hold, pinch }: Gestures) {
  let waiting: ReturnType<typeof setTimeout> | undefined, at = { x: 0, y: 0 };
  /** The click that ends a long press or a pinch is not a tap. */
  let taken = false;
  const letGo = () => clearTimeout(waiting);
  const holdAt = (target: EventTarget | null) => { if (!taken) taken = hold(target as Element); };
  surface.addEventListener('pointerdown', (event) => {
    letGo();
    taken = false;
    if (!event.isPrimary || event.button) return;
    at = { x: event.clientX, y: event.clientY };
    waiting = setTimeout(holdAt, HOLD_MS, event.target);
  });
  surface.addEventListener('pointermove', ({ clientX, clientY }) => { if (Math.hypot(clientX - at.x, clientY - at.y) > STILL) letGo(); });
  for (const end of ['pointerup', 'pointercancel', 'scroll']) surface.addEventListener(end, letGo);
  surface.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    letGo();
    holdAt(event.target);
  });
  surface.addEventListener('click', (event) => {
    if (taken) taken = false;
    else tap(event.target as Element);
  });

  let pinched: { apart: number; how: ReturnType<Gestures['pinch']> } | undefined;
  const apart = ({ touches: [a, b] }: TouchEvent) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  surface.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 2) return;
    letGo();
    taken = true;
    event.preventDefault();
    pinched = { apart: apart(event), how: pinch() };
  }, { passive: false });
  surface.addEventListener('touchmove', (event) => {
    if (!pinched || event.touches.length !== 2) return;
    event.preventDefault();
    pinched.how.by(apart(event) / pinched.apart);
  }, { passive: false });
  surface.addEventListener('touchend', () => {
    pinched?.how.end();
    pinched = undefined;
  });
}
