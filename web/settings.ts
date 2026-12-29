// The settings panel and the switches of the bar: each one shows a choice and tells the player when it changes.
import { INSTRUMENTS } from '../src/synth.ts';
import type { InstrumentName } from '../src/synth.ts';
import { chosen, save } from './choices.ts';
import { $, el } from './draw.ts';

/** The keys of a piano, from the one nearest to the usual Νη. */
const KEYS = ['Ντο', 'Ντο♯', 'Ρε', 'Μι♭', 'Μι', 'Φα', 'Φα♯', 'Σολ', 'Λα♭', 'Λα', 'Σι♭', 'Σι'];
const key = (pitch: number) => `Νη = ${KEYS[(pitch + KEYS.length) % KEYS.length]}`;
const percent = (value: number) => `${value}%`;

interface Host {
  /** The sound changes. */
  sound: () => void;
  /** Only the page changes; the music goes on. */
  page: () => void;
  size: (size: number) => void;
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
export const showSwitch = (name: 'repeat' | 'ramp') => { $<HTMLInputElement>(name).checked = chosen[name]; };
export let showSize: (size: number) => void;
export const sizeLimits = (): [number, number] => [Number($<HTMLInputElement>('size').min) / 100, Number($<HTMLInputElement>('size').max) / 100];

export function setUpSettings(host: Host) {
  for (const [name, { label }] of Object.entries(INSTRUMENTS) as [InstrumentName, { label?: string }][]) {
    if (!label) continue;
    radio('instruments', 'instrument', label, name === chosen.instrument, () => {
      chosen.instrument = name;
      save();
      host.sound();
    });
  }
  slider('speed', 0.01, percent, host.sound);
  slider('pitch', 1, key, host.sound);
  showSize = slider('size', 0.01, percent, host.size, true);
  for (const [name, changed] of [
    ...(['ison', 'attractions', 'qualities', 'beat', 'countIn', 'ramp', 'repeat', 'answer'] as const).map((n) => [n, host.sound] as const),
    ['names', host.page] as const,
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
