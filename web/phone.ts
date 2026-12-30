// What the app asks of the phone around it. The Android shell offers `phone`; a plain browser does what it can.
interface Shell { sounding(on: boolean): void }
const shell = (globalThis as { phone?: Shell }).phone;
let lock: Promise<WakeLockSentinel | undefined> | undefined;

/** While something sounds, the screen stays on and other apps give way. */
export function sounding(on: boolean) {
  if (shell) { shell.sounding(on); return; }
  if (on) lock ??= navigator.wakeLock?.request('screen').catch(() => undefined);
  else {
    void lock?.then((held) => held?.release());
    lock = undefined;
  }
}

/** A call, another player, headphones pulled out, or the app going out of sight. */
export function onInterruption(pause: () => void) {
  addEventListener('interrupted', pause); // sent by the shell
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}
