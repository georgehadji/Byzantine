// The panel that says what a melody is, where it was read, and what is not certain about it.
import { $, el, write } from './draw.ts';
import { kindOf, modeName, titleOf } from './names.ts';
import { openPanel } from './panel.ts';
import { scoreOf } from './scores.ts';
import type { Entry } from './scores.ts';
import { inLanguage, words } from './words.ts';

export async function tellAbout(entry: Entry) {
  const { source, doubts, tempo, style, written } = await scoreOf(entry);
  write($('about-title'), titleOf(entry));
  $('about-text').replaceChildren(...entry.formula ? [
    el('p', '', words.formulas.what(modeName(entry.mode), kindOf(entry.formula))),
    ...entry.formula.leads ? [el('p', '', words.formulas.leads)] : [],
    el('p', '', words.formulas.counted(entry.formula.times, entry.formula.pieces)),
    ...written.some((item) => item.kind === 'neume' && item.syllable === 'τά') ? [el('p', '', words.formulas.syllables)] : [],
    el('h3', '', words.library.source), el('p', '', words.formulas.from[entry.formula.origin]),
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
