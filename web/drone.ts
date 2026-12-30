// The panel that holds an ἴσον alone, to sing over.
import { isokratima, isonNotes } from '../src/exercises.ts';
import { niHzAt } from '../src/synth.ts';
import { chosen } from './choices.ts';
import { $, el } from './draw.ts';
import { openPanel } from './panel.ts';
import { end, start } from './playback.ts';
import { noteText, words } from './words.ts';

/** The ἴσον is made to stay behind a melody; alone it is sung out. */
const LOUDER = 2.2;
let held: HTMLButtonElement | undefined;

function release() {
  if (!held) return;
  held.ariaPressed = 'false';
  held = undefined;
  end();
}

export function openDrone() {
  end(); // the melody
  openPanel('drone');
}

export function setUpDrone() {
  for (const note of isonNotes()) {
    const button = el('button', 'choice', note.name.endsWith(',') ? words.lowNote(noteText(note.name)) : noteText(note.name));
    button.type = 'button';
    button.ariaPressed = 'false';
    button.addEventListener('click', () => {
      const again = held === button;
      release();
      if (again) return;
      start({ performance: isokratima(note), instrument: 'choir', niHz: niHzAt(chosen.pitch) }, { over: release }, LOUDER);
      held = button;
      button.ariaPressed = 'true';
    });
    $('drone-notes').append(button);
  }
  $('drone').addEventListener('close', release);
}
/** Whether an ἴσον is held now. */
export const isHeld = () => held !== undefined;
export { release as releaseDrone };
