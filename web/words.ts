// The language of the app: the one the user chose, or else the phone's if the app speaks it.
import type { Label, Language } from '../src/label.ts';
import { chosen } from './choices.ts';
import { el } from './words/el.ts';
import type { Words } from './words/el.ts';
import { en } from './words/en.ts';

/** Each language by its own name, so that its readers find it. */
export const LANGUAGES: Record<Language, { name: string; words: Words }> = { el: { name: 'Ελληνικά', words: el }, en: { name: 'English', words: en } };

export const language: Language = Object.hasOwn(LANGUAGES, chosen.language) ? chosen.language as Language : /^el\b/.test(navigator.language) ? 'el' : 'en';
export const { words } = LANGUAGES[language];
export const inLanguage = (label: Label) => label[language];
/** A name that is the same in every language, such as the first words of a hymn. */
export const same = (text: string): Label => ({ el: text, en: text });

/** Fills in the texts of index.html. They come before anything else is drawn. */
document.documentElement.lang = language;
document.title = words.page.app;
type Key = keyof Words['page'];
for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) e.textContent = words.page[e.dataset.t as Key];
for (const e of document.querySelectorAll<HTMLElement>('[data-t-label]')) e.ariaLabel = words.page[e.dataset.tLabel as Key];
