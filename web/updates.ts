// Newer versions of the app: looks for one once a day or when asked, and gets it when the user says so.
import { chosen } from './choices.ts';
import { $ } from './draw.ts';
import { updater } from './phone.ts';
import type { UpdateState } from './phone.ts';
import { words } from './words.ts';

const DAY = 24 * 60 * 60 * 1000;
const say = words.updates;

export function setUpUpdates() {
  if (!updater) return;
  const phone = updater, button = $<HTMLButtonElement>('update');
  let state: UpdateState | undefined;
  /** Whether the user is waiting for the answer. */
  let asked = false;
  const tell = (text: string, action: string, busy = false) => {
    $('update-status').textContent = text;
    button.textContent = action;
    button.disabled = busy;
  };
  const look = () => {
    tell(say.checking, say.check, true);
    phone.look();
  };
  phone.onChange((now) => {
    state = now;
    if (now.is === 'newest') localStorage.setItem('looked', String(Date.now()));
    if (now.is === 'found') {
      tell(say.found(now.name, (now.bytes / 1e6).toFixed(1).replace('.', words.explain.decimal)), say.get);
      $('news').hidden = false;
    } else if (now.is === 'loading') tell(say.loading(now.percent), say.get, true);
    else if (now.is === 'ready') tell(say.ready, say.install);
    else tell(now.is === 'newest' ? say.newest : asked ? say.failed : '', say.check);
  });
  button.addEventListener('click', () => {
    asked = true;
    if (state?.is === 'found' || state?.is === 'ready') phone.get();
    else look();
  });
  $('updates').hidden = false;
  $('version').textContent = say.version(phone.version);
  $('news').textContent = say.waiting;
  tell('', say.check);
  const last = Number(localStorage.getItem('looked'));
  if (chosen.autoUpdate && Math.abs(Date.now() - last) > DAY) look();
}
