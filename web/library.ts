// The panel where the user finds what can be opened.
import { perform } from '../src/engine.ts';
import { GENRES, SIZES } from '../src/neumes.ts';
import { search } from '../src/search.ts';
import { chosen } from './choices.ts';
import { $, el, radio, write } from './draw.ts';
import { intervals, kindOf, modeName, titleOf } from './names.ts';
import { openPanel } from './panel.ts';
import { group, row, rowOf, rowOfFormula } from './rows.ts';
import { PRACTICE, entries, find, plainOf } from './scores.ts';
import type { Entry } from './scores.ts';
import { words } from './words.ts';

/** The hymns of an ἦχος stand under it; the phrases written for practice stand with the scales. */
const shelfOf = ({ mode, practice }: Entry) => (practice ? PRACTICE : mode);

/** The user's own shelf: what they marked, and what they opened last. */
const OWN = PRACTICE + 1;

interface Host {
  isokratima: () => void;
  /** Opens the page of the θέσεις, at an ἦχος or where it was left. */
  formulas: (mode?: number) => void;
}
let host: Host;
let shelf = 1;

/** A row that stands among those of other shelves, and says where it belongs. */
function rowFromAnywhere(entry: Entry) {
  const { mode, style, formula, practice } = entry;
  const place = mode === PRACTICE ? words.practiceMode : `${modeName(mode)}, ${formula ? words.formulas.one(kindOf(formula)) : practice ? words.practiceMode.toLowerCase() : words.styles[style]}`;
  return formula ? rowOfFormula(entry, place) : rowOf(entry, undefined, place);
}

function ownRows() {
  const those = (files: string[]) => files.flatMap((file) => find(file) ?? []).map(rowFromAnywhere); // a deleted sheet is no more
  const favourites = those(chosen.favourites);
  return [
    ...group(words.library.favourites, favourites.length ? favourites : [el('p', 'soft', words.library.noFavourites)]),
    ...group(words.library.recent, those(chosen.recent)),
  ];
}

/** Lists what is looked for in place of the shelves. */
function look() {
  const query = $<HTMLInputElement>('search').value.trim();
  $('clear').hidden = !query; // style.css puts the shelves away while it is there
  if (!query) {
    $('found').textContent = '';
    listShelf();
    return;
  }
  const melodies = entries().filter((entry) => !entry.formula && plainOf(entry) === entry).map((entry) => ({
    entry, names: Object.values(entry.title!), more: [modeName(entry.mode), words.modesInFull[entry.mode - 1] ?? '', words.styles[entry.style], entry.genre ? words.library.genres[entry.genre] : '', entry.sheet ? words.library.fromPhoto : ''],
  }));
  const found = search(query, melodies);
  $('found').textContent = found.length ? words.library.found(found.length) : words.library.nothing;
  $('list').replaceChildren(...found.map(({ entry }) => rowFromAnywhere(entry)));
  $('choose').scrollTop = 0;
}

function listShelf() {
  const list = $('list');
  if (shelf === OWN) {
    list.replaceChildren(...ownRows());
    return;
  }
  const here = entries().filter((entry) => shelfOf(entry) === shelf);
  if (shelf !== PRACTICE) {
    const photos = here.filter(({ sheet }) => sheet);
    list.replaceChildren(
      ...photos.length ? group(words.library.photos, photos.map((entry) => rowOf(entry, undefined, words.styles[entry.style]))) : [],
      ...GENRES.flatMap((genre) => {
        const those = here.filter((entry) => entry.genre === genre);
        return those.length ? group(words.library.genres[genre], those.map((entry) => rowOf(entry, undefined, words.styles[entry.style]))) : [];
      }),
      ...group(words.library.apichimata, SIZES.flatMap((size) => here.filter(({ apichima }) => apichima?.size === size)).map((entry) => rowOf(entry))),
    );
    return;
  }
  const plain = here.filter(({ of, file }) => of === file);
  const withSteps = (entry: Entry) => rowOf(entry, undefined, intervals(perform(entry.score!)));
  list.replaceChildren(
    row(words.page.drone, words.library.drone, host.isokratima),
    ...group(words.library.scales, plain.filter(({ kind }) => kind === 'scale').map(withSteps)),
    ...group(words.library.chroai, plain.filter(({ kind }) => kind === 'chroa').map(withSteps)),
    ...group(words.library.phrases, here.filter(({ practice }) => practice).map((entry) => rowOf(entry, modeName(entry.mode), titleOf(entry)))),
  );
}

/** Opens the panel at what is playing. */
export function openLibrary(entry: Entry) {
  shelf = shelfOf(entry);
  $('modes').querySelectorAll('input')[shelf - 1].checked = true;
  $<HTMLInputElement>('search').value = '';
  look();
  openPanel('choose');
  $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  if (entry.formula) host.formulas(entry.mode);
}

/** What was marked on another screen shows among the user's own. */
export function refreshOwn() {
  if (shelf === OWN) look();
}

export function setUpLibrary(given: Host) {
  host = given;
  [...words.modes, words.practiceShelf, words.ownShelf].forEach((name, i) => {
    radio('modes', 'mode', name, false, () => { shelf = i + 1; listShelf(); });
  });
  $('formulas-count').textContent = words.formulas.all(entries().filter(({ formula }) => formula).length);
  $('open-formulas').addEventListener('click', () => host.formulas(shelf < PRACTICE ? shelf : undefined));
  $('search').addEventListener('input', look);
  $('clear').addEventListener('click', () => {
    $<HTMLInputElement>('search').value = '';
    look();
    $('search').focus();
  });
  $('search').addEventListener('keydown', (event) => { // the results are there already; the keyboard gives them room
    if (event.key === 'Enter' && !event.isComposing) $('search').blur();
  });
}
