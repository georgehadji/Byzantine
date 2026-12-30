// What fingers do on a surface that also scrolls: tap, hold, and pull two fingers apart; and on the knob of a slider.
const HOLD_MS = 450;
/** A finger that moves further than this is scrolling. */
const STILL = 10;

export interface Point { x: number; y: number }
export interface Gestures {
  tap: (target: Element) => void;
  /** Says whether there was anything to hold; if not, the finger may still tap. */
  hold: (target: Element) => boolean;
  /** Two fingers came down with this between them. `by` tells how far apart they are now, as a share of what it was, and where. */
  pinch: (at: Point) => { by: (share: number, at: Point) => void; end: () => void };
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
  const between = ({ touches: [a, b] }: TouchEvent): Point => ({ x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
  surface.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 2) return;
    letGo();
    taken = true;
    event.preventDefault();
    pinched = { apart: apart(event), how: pinch(between(event)) };
  }, { passive: false });
  surface.addEventListener('touchmove', (event) => {
    if (!pinched || event.touches.length !== 2) return;
    event.preventDefault();
    pinched.how.by(apart(event) / pinched.apart, between(event));
  }, { passive: false });
  for (const end of ['touchend', 'touchcancel']) {
    surface.addEventListener(end, () => {
      pinched?.how.end();
      pinched = undefined;
    });
  }
}

/** So long after the user moved a surface it is left where they put it. */
const LOOKING_MS = 4000;
/** Tells whether the user is looking somewhere else than where the melody is, having moved the surface there. `taken`: they move it now. */
export function onOwnWay(surface: HTMLElement, taken: () => void) {
  let down = false, until = 0;
  surface.addEventListener('touchstart', () => { down = true; }, { passive: true });
  surface.addEventListener('scroll', () => {
    if (!down) return;
    until = Infinity;
    taken();
  }, { passive: true });
  for (const end of ['touchend', 'touchcancel']) {
    surface.addEventListener(end, (event) => {
      down = (event as TouchEvent).touches.length > 0;
      if (!down && until === Infinity) until = performance.now() + LOOKING_MS;
    });
  }
  surface.addEventListener('wheel', () => {
    until = performance.now() + LOOKING_MS;
    taken();
  }, { passive: true });
  return { looks: () => performance.now() < until, over: () => { until = 0; } };
}

/** As near as this a finger takes the knob, not the line. */
const REACH = 24;
/** About the width of the knob as the browser draws it. */
const KNOB = 16;
/**
 * Lets a finger take the knob of a slider where it is and move it by as much as it moves itself. The browser alone would
 * first bring the middle of the knob under the finger, and the place would jump.
 */
export function onKnob(slider: HTMLInputElement) {
  let grab: { id: number; x: number; value: number; moved: boolean } | undefined;
  const range = () => Number(slider.max) - Number(slider.min);
  slider.addEventListener('pointerdown', ({ isPrimary, button, pointerId, clientX }) => {
    if (!isPrimary || button || slider.disabled || !range()) return;
    const { left, width } = slider.getBoundingClientRect(), value = Number(slider.value);
    const knob = left + KNOB / 2 + ((value - Number(slider.min)) / range()) * (width - KNOB);
    if (Math.abs(clientX - knob) > REACH) return;
    grab = { id: pointerId, x: clientX, value, moved: false };
    slider.setPointerCapture(pointerId);
    slider.focus({ preventScroll: true });
  });
  // With these the browser would begin its own way of dragging.
  for (const start of ['touchstart', 'mousedown']) slider.addEventListener(start, (event) => { if (grab) event.preventDefault(); }, { passive: false });
  slider.addEventListener('pointermove', ({ pointerId, clientX }) => {
    if (pointerId !== grab?.id || (!grab.moved && clientX === grab.x)) return;
    grab.moved = true;
    slider.value = String(grab.value + ((clientX - grab.x) / (slider.clientWidth - KNOB)) * range()); // it keeps to its ends by itself
    slider.dispatchEvent(new Event('input'));
  });
  for (const end of ['pointerup', 'pointercancel'] as const) {
    slider.addEventListener(end, ({ pointerId }) => {
      if (pointerId !== grab?.id) return;
      const { moved } = grab;
      grab = undefined;
      if (moved) slider.dispatchEvent(new Event('change'));
    });
  }
}
