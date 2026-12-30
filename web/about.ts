// The panel that says what a melody is, where it was read, and what is not certain about it.
import type { Kind } from '../src/formulas.ts';
import { $, el, write } from './draw.ts';
import { modeName, titleOf } from './names.ts';
import { openPanel } from './panel.ts';
import { scoreOf } from './scores.ts';
import type { Entry } from './scores.ts';
import { inLanguage, words } from './words.ts';

/** The monastery has lists for three kinds. The others were found in the books, and some of the papadic ones too. */
const SOURCES = {
  syntomon: 'fromBooks', heirmologic: 'fromLists', 'slow-heirmologic': 'fromBooks', sticheraric: 'fromLists', papadic: 'fromBoth',
} as const satisfies Record<Kind, string>;

export async function tellAbout(entry: Entry) {
  const { source, doubts, tempo, style, written } = await scoreOf(entry);
  write($('about-title'), titleOf(entry));
  $('about-text').replaceChildren(...entry.formula ? [
    el('p', '', words.formulas.what(modeName(entry.mode), words.formulas.kinds[entry.formula.kind])),
    el('p', '', words.formulas.counted(entry.formula.times, entry.formula.pieces)),
    ...written.some((item) => item.kind === 'neume' && item.syllable === 'τά') ? [el('p', '', words.formulas.syllables)] : [],
    el('h3', '', words.library.source), el('p', '', words.formulas[SOURCES[entry.formula.kind]]),
    el('p', 'soft', words.library.unheard),
  ] : [
    el('p', '', words.library.hymn(modeName(entry.mode), words.styles[style], tempo)),
    ...source ? [el('h3', '', words.library.source), write(el('p'), `${source.replace('σ.', words.library.page)}.`)] : [],
    el('h3', '', words.library.doubts),
    doubts ? el('ul', '', ...doubts.map((doubt) => el('li', '', inLanguage(doubt)))) : el('p', '', words.library.noDoubts),
    el('p', 'soft', words.library.unheard),
  ]);
  openPanel('about');
}
