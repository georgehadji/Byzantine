// Says which rows of a table on the standard input the engine can play. pick.py leaves the others out. A line for each: its number, and the keys of the
// signs that its first and its last μαρτυρία must have by our theory, for comparison with the printed ones.
import { readFileSync } from 'node:fs';
import { perform } from '../../src/engine.ts';
import { parseFormulas } from '../../src/formulas.ts';
import { page } from '../../src/page.ts';
import { stationKeys } from '../../web/ez.ts';

const [head, body] = readFileSync(0, 'utf8').split(/^---\s*$/m);
for (const row of body.split('\n').filter((line) => /^\d/.test(line))) {
  try {
    const [{ number, score }] = parseFormulas(`${head}---\n${row}\n`);
    const signs = page(score, perform(score)).flatMap((cell) => (cell.kind === 'martyria' ? [stationKeys(cell)] : []));
    console.log(number, ...signs);
  } catch (reason) {
    console.error(`${row}: ${(reason as Error).message}`);
  }
}
