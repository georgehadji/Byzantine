// Where the app starts: builds its parts and connects them. Only this file knows them all.
import { onChoice, chosen } from './choices.ts';
import { $, el } from './draw.ts';
import { isHeld, openDrone, releaseDrone, setUpDrone } from './drone.ts';
import { openFormulas, setUpFormulas } from './formula-page.ts';
import { openLibrary, refreshOwn, setUpLibrary } from './library.ts';
import { openPanel } from './panel.ts';
import { latePhoto, onInterruption } from './phone.ts';
import { onPhoto } from './photo.ts';
import { halt, open, openedEntry, pause, play, setUpPlayer } from './player.ts';
import { setUpPress } from './press.ts';
import { openSheet, readNew, setUpReading } from './read.ts';
import { setUpRows } from './rows.ts';
import { PRACTICE, drillsOf, find, first, ofSheet, sheetCount } from './scores.ts';
import { setUpSettings } from './settings.ts';
import { setUpUpdates } from './updates.ts';

// Android enlarges every text by the size chosen in the phone's settings.
const probe = el('span', 'hidden', 'Α');
probe.style.cssText = 'height: auto; font: 20px/20px serif';
document.body.append(probe);
const textScale = probe.offsetHeight / 20;
document.documentElement.style.setProperty('--text-scale', String(textScale));
document.documentElement.classList.toggle('large-text', textScale > 1.2);
probe.remove();

setUpPress();
setUpSettings();
setUpPlayer();
setUpUpdates();
setUpDrone();
setUpFormulas();
setUpRows({
  // Another scale is practised in the same way.
  open: (entry) => void open(drillsOf(entry).find(({ drill }) => drill === openedEntry().drill) ?? entry),
  correct(sheet) { halt(); openSheet(sheet); },
});
setUpLibrary({
  isokratima() { halt(); openDrone(); },
  formulas: openFormulas,
});
$('formulas').addEventListener('close', refreshOwn);
setUpReading({
  listen(sheet, atOnce) { void open(ofSheet(sheet)!).then(() => { if (atOnce) play(undefined, true); }); },
  closed() { void open(find(chosen.file) ?? first()); },
});
onChoice(['language'], () => { // every text is written once, when the page loads
  sessionStorage.setItem('open', 'settings');
  location.reload();
});

addEventListener('keydown', (event) => { // as in every player, unless something else is meant
  if (event.key !== ' ' || event.target !== document.body || $('player').hidden) return;
  event.preventDefault();
  $('play').click();
});
$('open-choose').addEventListener('click', () => openLibrary(openedEntry()));
$('open-sound').addEventListener('click', () => openPanel('sound'));
$('open-settings').addEventListener('click', () => openPanel('settings'));
$('correct').addEventListener('click', () => {
  const { sheet } = openedEntry();
  if (!sheet) return;
  halt();
  openSheet(sheet);
});
function readFrom(photo: Blob) {
  const { mode } = openedEntry();
  halt();
  readNew(photo, mode === PRACTICE ? 1 : mode, sheetCount());
}
onPhoto($<HTMLInputElement>('photo'), readFrom);
onInterruption(() => { if (isHeld()) releaseDrone(); else pause(); });

// A damaged sheet must not keep the app from opening.
await open(find(chosen.file) ?? first()).catch(() => open(first()));
for (const id of ['play', 'open-choose', 'explain']) $<HTMLButtonElement>(id).disabled = false;
if (sessionStorage.getItem('open') === 'settings') openPanel('settings', true);
sessionStorage.removeItem('open');
const late = await latePhoto();
if (late) readFrom(late);
