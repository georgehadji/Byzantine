// The settings page, the panel of voice and practice, and the switches of the bar: each one shows a choice and tells the player when it changes.
import { INSTRUMENTS } from '../src/synth.ts';
import type { InstrumentName } from '../src/synth.ts';
import type { Label } from '../src/label.ts';
import { chosen, save } from './choices.ts';
import { $, el } from './draw.ts';
import { darken } from './phone.ts';
import { LANGUAGES, inLanguage, language, words } from './words.ts';

/** The key of a piano where Νη stands. The usual one is nearest to Do. */
const key = (pitch: number) => `${words.notes.ni} = ${words.keys[(pitch + words.keys.length) % words.keys.length]}`;
const percent = (value: number) => `${value}%`;

interface Host {
  /** Another ἀπήχημα comes first. */
  apichima: () => void;
  /** The sound changes. */
  sound: () => void;
  /** Only the page changes; the music goes on. */
  page: () => void;
  size: (size: number) => void;
  /** Everything the app says changes. */
  language: () => void;
  /** Asks for the microphone, or lets it go. False if it was refused. */
  listen: (on: boolean) => Promise<boolean>;
}

const night = matchMedia('(prefers-color-scheme: dark)');
/** The colours the user chose, or the phone's. */
function showTheme() {
  document.documentElement.dataset.theme = chosen.theme;
  darken(chosen.theme ? chosen.theme === 'dark' : night.matches);
}

export function radio(group: string, name: string, text: string, checked: boolean, choose: () => void) {
  const input = el('input');
  Object.assign(input, { type: 'radio', name, checked });
  input.addEventListener('change', choose);
  $(group).append(el('label', '', input, el('span', '', text)));
  return input;
}

function slider(name: 'speed' | 'pitch' | 'size', unit: number, text: (value: number) => string, use: (value: number) => void, live = false) {
  const input = $<HTMLInputElement>(name);
  const tell = () => { $(`${name}-text`).textContent = input.ariaValueText = text(Number(input.value)); };
  const set = (value: number) => {
    input.value = String(value / unit);
    chosen[name] = Number(input.value) * unit; // the slider keeps it within its limits
    tell();
  };
  set(chosen[name]);
  input.addEventListener('input', () => {
    tell();
    if (live) use(Number(input.value) * unit);
  });
  input.addEventListener('change', () => {
    set(Number(input.value) * unit);
    save();
    use(chosen[name]);
  });
  return set;
}

/** Shows a switch as it stands now. */
export const showSwitch = (name: 'repeat' | 'answer') => { $<HTMLInputElement>(name).checked = chosen[name]; };
export let showSize: (size: number) => void;
export const sizeLimits = (): [number, number] => [Number($<HTMLInputElement>('size').min) / 100, Number($<HTMLInputElement>('size').max) / 100];

export function setUpSettings(host: Host) {
  for (const [name, { label }] of Object.entries(INSTRUMENTS) as [InstrumentName, { label?: Label }][]) {
    if (!label) continue;
    radio('instruments', 'instrument', inLanguage(label), name === chosen.instrument, () => {
      chosen.instrument = name;
      save();
      host.sound();
    });
  }
  for (const [size, text] of [['', words.page.noApichima], ['small', words.page.smallApichima], ['large', words.page.largeApichima]] as const) {
    radio('apichimata', 'apichima', text, size === chosen.apichima, () => {
      chosen.apichima = size;
      save();
      host.apichima();
    });
  }
  for (const [name, { name: own }] of Object.entries(LANGUAGES)) {
    radio('languages', 'language', own, name === language, () => {
      chosen.language = name;
      save();
      host.language();
    }).nextElementSibling!.setAttribute('lang', name);
  }
  for (const [theme, text] of [['', words.page.themePhone], ['light', words.page.themeLight], ['dark', words.page.themeDark]] as const) {
    radio('themes', 'theme', text, theme === chosen.theme, () => {
      chosen.theme = theme;
      save();
      showTheme();
    });
  }
  showTheme();
  night.addEventListener('change', showTheme);
  slider('speed', 0.01, percent, host.sound);
  slider('pitch', 1, key, host.sound);
  showSize = slider('size', 0.01, percent, host.size, true);
  const listen = $<HTMLInputElement>('listen-in');
  listen.checked = chosen.listen;
  listen.addEventListener('change', async () => {
    const allowed = await host.listen(listen.checked);
    chosen.listen = listen.checked && allowed;
    listen.checked = chosen.listen;
    $('listen-refused').hidden = allowed;
    if (chosen.listen) { // it listens where the singer answers
      chosen.answer = true;
      showSwitch('answer');
    }
    save();
    host.sound();
  });
  for (const [name, changed] of [
    ...(['ison', 'attractions', 'qualities', 'beat', 'countIn', 'ramp', 'repeat', 'answer'] as const).map((n) => [n, host.sound] as const),
    ['names', host.page] as const, ['attractionSigns', host.page] as const, ['autoUpdate', () => undefined] as const,
  ]) {
    const input = $<HTMLInputElement>(name);
    input.checked = chosen[name];
    input.addEventListener('change', () => {
      chosen[name] = input.checked;
      if (name === 'ramp' && chosen.ramp) { // it is a way to repeat
        chosen.repeat = true;
        showSwitch('repeat');
      }
      save();
      changed();
    });
  }
}
