// Shows a press as the finger comes down. The browser's own `:active` waits about a tenth of a second on a page that
// scrolls, to see whether the finger will move. What the press does still waits for the finger to leave.
const PRESSABLE = 'button, select, summary, label, .cell, .bar';
/** So far beside it the finger still means it. */
const AROUND = 10;

export function setUpPress() {
  let pressed: Element | undefined;
  const release = () => {
    pressed?.classList.remove('pressed');
    pressed = undefined;
  };
  addEventListener('pointerdown', ({ target, isPrimary, button }) => {
    release();
    if (!isPrimary || button || !(target instanceof Element)) return;
    pressed = target.closest(PRESSABLE) ?? undefined;
    pressed?.classList.add('pressed');
  }, { passive: true });
  addEventListener('pointermove', ({ clientX: x, clientY: y }) => {
    if (!pressed) return;
    const { left, right, top, bottom } = pressed.getBoundingClientRect();
    if (x < left - AROUND || x > right + AROUND || y < top - AROUND || y > bottom + AROUND) release();
  }, { passive: true });
  for (const end of ['pointerup', 'pointercancel', 'blur']) addEventListener(end, release);
}
