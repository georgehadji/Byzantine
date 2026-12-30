// The language of the app: the one the user chose, or else the phone's if the app speaks it.
import type { Label, Language } from '../src/label.ts';
import type { NoteName } from '../src/notes.ts';
import { chosen } from './choices.ts';
import { el } from './words/el.ts';
import type { Words } from './words/el.ts';
import { en } from './words/en.ts';

/** Each language by its own name, so that its readers find it. */
export const LANGUAGES: Record<Language, { name: string; words: Words }> = { el: { name: 'Ελληνικά', words: el }, en: { name: 'English', words: en } };

export const language: Language = Object.hasOwn(LANGUAGES, chosen.language) ? chosen.language as Language : /^el\b/.test(navigator.language) ? 'el' : 'en';
export const { words } = LANGUAGES[language];
export const inLanguage = (label: Label) => label[language];
/** A note as the user reads it, such as "Νη΄" for ni'. */
export const noteText = (name: string) => name.replace(/[a-z]+/, (n) => words.notes[n as NoteName]).replaceAll("'", '΄').replace(',', '');

/** Fills in the texts of index.html. They come before anything else is drawn. */
document.documentElement.lang = language;
document.title = words.page.app;
type Key = keyof Words['page'];
for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) e.textContent = words.page[e.dataset.t as Key];
for (const e of document.querySelectorAll<HTMLElement>('[data-t-label]')) e.ariaLabel = words.page[e.dataset.tLabel as Key];
