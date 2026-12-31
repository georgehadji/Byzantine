// What the app asks of the phone around it. The Android shell offers `phone`; a plain browser does what it can.
interface Shell {
  sounding(on: boolean): void;
  darken?(on: boolean): void;
  /** Whether the phone has its dark colours. An event named `night` tells that it may have changed. */
  night?(): boolean;
  /** Whether a photo came after Android had closed the app; it then waits at `/photo`. */
  hasPhoto?(): boolean;
  /** The name of the version that runs. */
  version?(): string;
  /** Both answer with events named `update`, whose detail is an `UpdateState`. */
  lookForUpdate?(): void;
  getUpdate?(): void;
}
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

const night = matchMedia('(prefers-color-scheme: dark)');
/** Whether the phone has its dark colours now. The shell is asked first, because Android's WebView may know only how it was when the app started. */
export const isNight = () => shell?.night?.() ?? night.matches;
export function onNight(tell: () => void) {
  night.addEventListener('change', tell);
  addEventListener('night', tell); // sent by the shell
}

/** The photo that the user took while Android closed the app to make room for the camera. It can be had once. */
export async function latePhoto(): Promise<Blob | undefined> {
  if (!shell?.hasPhoto?.()) return undefined;
  const answer = await fetch('/photo').catch(() => undefined);
  return answer?.ok ? answer.blob() : undefined;
}

/** The phone's own bars above and below the app follow its colours. */
export const darken = (on: boolean) => shell?.darken?.(on);

export type UpdateState =
  | { is: 'newest' | 'failed' | 'ready' }
  | { is: 'found'; name: string; bytes: number }
  | { is: 'loading'; percent: number };
/** Only an app that was not installed from a store looks after its own updates. */
export const updater = shell?.version && {
  version: shell.version(),
  look: () => shell.lookForUpdate!(),
  get: () => shell.getUpdate!(),
  onChange(tell: (state: UpdateState) => void) { addEventListener('update', (event) => tell((event as CustomEvent<UpdateState>).detail)); },
};
