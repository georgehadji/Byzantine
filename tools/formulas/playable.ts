// Says which rows of a table on the standard input the engine can play, one number a line. pick.py leaves the others out.
import { readFileSync } from 'node:fs';
import { perform } from '../../src/engine.ts';
import { parseFormulas } from '../../src/formulas.ts';

const [head, body] = readFileSync(0, 'utf8').split(/^---\s*$/m);
for (const row of body.split('\n').filter((line) => /^\d/.test(line))) {
  try {
    const [{ number, score }] = parseFormulas(`${head}---\n${row}\n`);
    perform(score);
    console.log(number);
  } catch (reason) {
    console.error(`${row}: ${(reason as Error).message}`);
  }
}
