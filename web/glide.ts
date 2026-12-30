// Moves one number on the screen as a spring would. It can be caught, turned or sent elsewhere at any moment, and goes on
// from where it is seen, with the speed it has.
import { CALM, isAtRest, sprung } from '../src/motion.ts';
import type { Motion, Spring } from '../src/motion.ts';

/** A longer pause between two frames, as when the app was away, must not count as time that passed. */
const LONGEST_FRAME = 0.05;

interface Way { target: number; spring: Spring; then?: () => void }

export function glide(show: (at: number) => void) {
  let now: Motion = { at: 0, speed: 0 }, way: Way | undefined, frame = 0, before = 0;
  const put = (next: Motion) => { now = next; show(next.at); };
  const step = (ms: number) => {
    const { target, spring, then } = way!;
    const next = sprung(now, target, spring, Math.min(LONGEST_FRAME, Math.max(0, ms - before) / 1000));
    before = ms;
    if (!isAtRest(next, target)) {
      frame = requestAnimationFrame(step);
      put(next);
      return;
    }
    way = undefined;
    put({ at: target, speed: 0 });
    then?.();
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    way = undefined;
  };
  return {
    at: () => now.at,
    moves: () => way !== undefined,
    stop,
    /** Stops it where it is seen, or puts it at once where it is told. */
    hold(at = now.at) { stop(); put({ at, speed: 0 }); },
    /** `then` is not called if it is caught or sent elsewhere on the way. */
    to(target: number, { speed = now.speed, spring = CALM, then }: { speed?: number; spring?: Spring; then?: () => void } = {}) {
      now = { at: now.at, speed };
      if (!way) {
        before = performance.now();
        frame = requestAnimationFrame(step);
      }
      way = { target, spring, then };
    },
  };
}

const less = matchMedia('(prefers-reduced-motion: reduce)');
/** The phone asks for less movement. */
export const isCalm = () => less.matches;
