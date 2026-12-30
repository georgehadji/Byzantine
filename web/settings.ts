// The settings page, the panel of voice and practice, and the switches of the bar: each one shows a choice and changes it.
// What a change does elsewhere is not known here; whoever cares follows it with `onChoice`.
import { INSTRUMENTS } from '../src/instruments.ts';
import type { InstrumentName } from '../src/instruments.ts';
import { SIZES } from '../src/neumes.ts';
import type { Size } from '../src/neumes.ts';
import { DEFAULT_THEORY, THEORIES } from '../src/theories/index.ts';
import type { Label } from '../src/label.ts';
import { LIMITS, choose, chosen, onChoice } from './choices.ts';
import { $, radio } from './draw.ts';
import { openMicrophone } from './microphone.ts';
import { darken } from './phone.ts';
import { LANGUAGES, inLanguage, language, words } from './words.ts';

/** The key of a piano where Νη stands. The usual one is nearest to Do. */
const key = (pitch: number) => `${words.notes.ni} = ${words.keys[(pitch + words.keys.length) % words.keys.length]}`;
const percent = (value: number) => `${Math.round(value * 100)}%`;

const night = matchMedia('(prefers-color-scheme: dark)');
/** The colours the user chose, or the phone's. */
function showTheme() {
  document.documentElement.dataset.theme = chosen.theme;
  darken(chosen.theme ? chosen.theme === 'dark' : night.matches);
}

/** `live` follows the finger; otherwise the choice changes when it lets go. */
function slider(name: 'speed' | 'pitch' | 'size', text: (value: number) => string, live = false) {
  const input = $<HTMLInputElement>(name), { from, to, steps } = LIMITS[name];
  Object.assign(input, { min: from, max: to, step: 1 / steps });
  const tell = () => { $(`${name}-text`).textContent = input.ariaValueText = text(Number(input.value)); };
  const show = () => {
    input.value = String(chosen[name]);
    tell();
  };
  const use = () => choose({ [name]: Number(input.value) });
  show();
  onChoice([name], show);
  input.addEventListener('input', live ? use : tell);
  input.addEventListener('change', use);
}

/** Those that only turn their choice on and off. */
const SWITCHES = ['ison', 'attractions', 'qualities', 'beat', 'countIn', 'ramp', 'repeat', 'answer', 'names', 'attractionSigns', 'autoUpdate', 'chart'] as const;
type Switch = (typeof SWITCHES)[number] | 'listen';
/** The parts of the page whose names were taken. */
const ID: Partial<Record<Switch, string>> = { listen: 'listen-in', chart: 'chart-view' };
function toggle(name: Switch, use: (on: boolean) => void = (on) => choose({ [name]: on })) {
  const input = $<HTMLInputElement>(ID[name] ?? name);
  const show = () => { input.checked = chosen[name]; };
  show();
  onChoice([name], show);
  input.addEventListener('change', () => use(input.checked));
}

export function setUpSettings() {
  for (const [name, { label }] of Object.entries(INSTRUMENTS) as [InstrumentName, { label?: Label }][]) {
    if (label) radio('instruments', 'instrument', inLanguage(label), name === chosen.instrument, () => choose({ instrument: name }));
  }
  const sizes: Record<Size, string> = { small: words.page.smallApichima, large: words.page.largeApichima };
  for (const size of ['', ...SIZES] as const) {
    radio('apichimata', 'apichima', size ? sizes[size] : words.page.noApichima, size === chosen.apichima, () => choose({ apichima: size }));
  }
  for (const [name, { name: own }] of Object.entries(LANGUAGES)) {
    radio('languages', 'language', own, name === language, () => choose({ language: name })).nextElementSibling!.setAttribute('lang', name);
  }
  for (const [theme, text] of [['', words.page.themePhone], ['light', words.page.themeLight], ['dark', words.page.themeDark]] as const) {
    radio('themes', 'theme', text, theme === chosen.theme, () => choose({ theme }));
  }
  $('school').textContent = inLanguage(THEORIES[DEFAULT_THEORY].about);
  showTheme();
  onChoice(['theme'], showTheme);
  night.addEventListener('change', showTheme);
  slider('speed', percent);
  slider('pitch', key);
  slider('size', percent, true);
  for (const name of SWITCHES) toggle(name);
  toggle('listen', async (on) => {
    const allowed = !on || await openMicrophone(); // asks the user; the player lets it go again until a melody plays
    $('listen-refused').hidden = allowed;
    if (allowed) choose({ listen: on });
    else $<HTMLInputElement>('listen-in').checked = false;
  });
}
