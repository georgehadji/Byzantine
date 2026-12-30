import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const web = (file: string) => readFileSync(new URL(`../web/${file}`, import.meta.url), 'utf8');
const css = web('style.css'), html = web('index.html');

type Colours = Record<string, string>;
const coloursOf = (block: string): Colours => Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{3,6})/g)].map(([, name, value]) => [name, value]));

/** Every set of colours in the style sheet, laid over the one it changes. */
function themes(): Record<string, Colours> {
  const blocks = [...css.matchAll(/:root[^{]*\{([^}]*--red[^}]*)\}/g)].map((m) => coloursOf(m[1]));
  const [light, darkPhone, dark, lightMore, darkPhoneMore, darkMore] = blocks;
  assert.equal(blocks.length, 6);
  assert.deepEqual(darkPhone, dark, 'the dark colours are the same whether the phone or the user chose them');
  assert.deepEqual(darkPhoneMore, darkMore);
  return { light, dark, 'light, more contrast': { ...light, ...lightMore }, 'dark, more contrast': { ...dark, ...darkMore } };
}

function luminance(hex: string): number {
  const full = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * r + .7152 * g + .0722 * b;
}

function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + .05) / (low + .05);
}

test('every colour stands out enough (WCAG 2.2: words 4.5 to 1, edges 3 to 1, and 7 and 4.5 when the phone asks for more)', () => {
  const words = [['ink', 'page'], ['ink', 'panel'], ['soft', 'page'], ['soft', 'panel'], ['red', 'page'], ['red', 'panel'], ['on-red', 'red'],
    ['panel', 'reached'], ['panel', 'near'], ['page', 'ink']];
  for (const [theme, colours] of Object.entries(themes())) {
    const more = theme.includes('more');
    const holds = (pairs: string[][], least: number) => {
      for (const [a, b] of pairs) {
        const ratio = contrast(colours[a], colours[b]);
        assert.ok(ratio >= least, `${theme}: ${a} on ${b} is ${ratio.toFixed(2)}, less than ${least}`);
      }
    };
    holds(words, more ? 7 : 4.5);
    holds([['edge', 'page'], ['edge', 'panel']], more ? 4.5 : 3);
  }
});

test('every control says what it is', () => {
  const named = /data-t(-label)?="/;
  // Those that the program names when it fills them: the title of the melody, play and pause, and the update.
  const byProgram = ['open-choose', 'play', 'update'];
  for (const [whole, id] of [...html.matchAll(/<button\b[^>]*?(?:id="([\w-]+)")?[^>]*>.*?<\/button>/gs)].map((m) => [m[0], /id="([\w-]+)"/.exec(m[0])?.[1] ?? ''])) {
    assert.ok(named.test(whole) || byProgram.includes(id), `a button without a name: ${whole.slice(0, 90)}`);
  }
  for (const [input] of html.matchAll(/<(?:input|select)\b[^>]*>/g)) {
    if (/data-t-label="/.test(input)) continue;
    const label = [...html.matchAll(/<label\b.*?<\/label>/gs)].map((m) => m[0]).find((l) => l.includes(input));
    assert.ok(label && named.test(label), `a field without a name: ${input}`);
    // An <output> can have a label too, and would take the one that is meant for the slider.
    if (label.includes('<output')) assert.match(label, new RegExp(`^<label[^>]* for="${/id="([\w-]+)"/.exec(input)![1]}"`));
  }
});

test('whoever cannot see, hold or tell colours apart misses nothing', () => {
  assert.doesNotMatch(html, /user-scalable=no|maximum-scale/, 'the page may be enlarged');
  assert.match(css, /:focus-visible[^{]*\{ outline: 3px/, 'what has the focus is ringed');
  assert.match(css, /\.cell\.now \{[^}]*box-shadow/, 'the sounding neume has a line, not only a tint');
  assert.match(css, /\.cell\.part \{[^}]*box-shadow/, 'the repeated part has a line, not only a tint');
  for (const id of ['sign-back', 'sign-on', 'play-here', 'explain']) assert.ok(html.includes(`id="${id}"`), `${id}: the way to a neume without holding it`);
});

test('no heading is cut off, and whatever is pressed shows it', () => {
  // Only the name of the hymn under it is, on the narrowest phones at the largest text; the list has it whole.
  for (const rule of [/#title(?:\.long)? \{([^}]*)\}/g, /(?<!large-text )#style \{([^}]*)\}/g, /h[12] \{([^}]*)\}/g]) {
    for (const [, inside] of css.matchAll(rule)) assert.doesNotMatch(inside, /ellipsis|line-clamp|nowrap/);
  }
  assert.match(css, /button:active:enabled/);
  assert.match(css, /button\.pressed:enabled/);
  assert.match(css, /\.cell\.pressed/);
  assert.match(css, /dialog\.whole \{[^}]*height: calc\(100% - 1px\)/, 'Android would tell a screen reader wrong places');
  assert.match(css, /dialog \{[^}]*scroll-padding/, 'what has the focus is not under the heading of its panel');
});
