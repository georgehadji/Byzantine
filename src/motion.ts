// How a thing moves once a finger has let it go: by a spring, to where the throw would carry it, and with resistance
// past an edge. Only arithmetic; it knows no clock and no page. Places are in pixels, speeds in pixels a second.

export interface Motion { at: number; speed: number }
/** `damping` 1 comes to rest without swinging past; `response` is about the seconds it takes. */
export interface Spring { damping: number; response: number }

export const CALM: Spring = { damping: 1, response: 0.3 };
/** For what a finger threw: it may swing past a little. */
export const THROWN: Spring = { damping: 0.8, response: 0.3 };

/** Where a spring that pulls to `target` has brought it after so many seconds. Exact, however long the step is. */
export function sprung({ at, speed }: Motion, target: number, { damping, response }: Spring, seconds: number): Motion {
  const pull = (2 * Math.PI) / response, off = at - target;
  if (damping >= 1) {
    const push = speed + pull * off, left = Math.exp(-pull * seconds);
    return { at: target + (off + push * seconds) * left, speed: (push - pull * (off + push * seconds)) * left };
  }
  const slowing = damping * pull, swing = pull * Math.sqrt(1 - damping ** 2), push = (speed + slowing * off) / swing;
  const left = Math.exp(-slowing * seconds), cos = Math.cos(swing * seconds), sin = Math.sin(swing * seconds);
  return {
    at: target + (off * cos + push * sin) * left,
    speed: ((push * swing - slowing * off) * cos - (off * swing + slowing * push) * sin) * left,
  };
}
export const isAtRest = ({ at, speed }: Motion, target: number) => Math.abs(at - target) < 0.5 && Math.abs(speed) < 20;

/** What is left of the speed after each thousandth of a second, as when a page is thrown. */
const GLIDING = 0.998;
/** Where it would come to rest if nothing stopped it. */
export const thrownTo = ({ at, speed }: Motion) => at + ((speed / 1000) * GLIDING) / (1 - GLIDING);

/** How far a thing follows a finger that pulls it past its edge: less and less, and never as far as `room`. */
export const stretched = (past: number, room: number) => room * (1 - 1 / ((past * 0.55) / room + 1));

export interface Trace { at: number; ms: number }
const LOOK_BACK_MS = 100;
/** The speed of a finger as it lets go, by its last places. One that had stopped has none. */
export function speedOf(trace: readonly Trace[], now: number): number {
  const late = trace.filter(({ ms }) => now - ms <= LOOK_BACK_MS), first = late[0], last = late.at(-1);
  return first && last && last.ms > first.ms ? ((last.at - first.at) / (last.ms - first.ms)) * 1000 : 0;
}
