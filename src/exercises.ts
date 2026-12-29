// Exercises made from a school's own data: every scale up and down, and every χρόα around its note.
// A school that adds a scale or a χρόα gets its exercise without any change here.
import { parseScore } from './neumes.ts';
import type { Score } from './neumes.ts';
import { THEORIES } from './theories/index.ts';
import type { TheoryName } from './theories/index.ts';

export interface Exercise { id: string; kind: 'scale' | 'chroa'; title: string; score: Score }

const TEMPO = 72;
const walk = (steps: number) => Array(Math.abs(steps)).fill(steps < 0 ? 'apostrophos' : 'oligon');

/** From the note that carries the sign through each turning point; every stretch ends on a longer note. */
function exercise(kind: Exercise['kind'], name: string, title: string, note: string, sign: string, turns: number[]): Exercise {
  let at = 0;
  const stretches = turns.map((turn) => {
    const steps = walk(turn - at);
    at = turn;
    return steps.join(' ');
  });
  const neumes = [`[ison:${note}] ison+${sign}`, ...stretches].join('+klasma\n') + `+dipli [${note}]`;
  // The mode only lends its pitch: no έλξη applies while the sign is in force.
  const score = parseScore(`title: ${title}\nmode: 8\nstyle: papadic\ntempo: ${TEMPO}\nstart: ${note}\n---\n${neumes}`);
  return { id: `${kind}:${name}`, kind, title, score };
}

export function exercises(school: TheoryName = 'committee'): Exercise[] {
  const { scales, chroai } = THEORIES[school];
  return [
    ...Object.entries(scales).map(([name, { label, from }]) =>
      exercise('scale', name, label, from, `@${name}:${from}`, [7, 0])),
    ...Object.entries(chroai).map(([name, { label, on, moved }]) => {
      const reach = Object.keys(moved).map(Number);
      const turns = [Math.min(...reach), Math.max(...reach), 0].filter((turn, i, all) => turn !== (all[i - 1] ?? 0));
      return exercise('chroa', name, label, on, `@${name}`, turns);
    }),
  ];
}
