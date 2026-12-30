import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const web = (file: string) => readFileSync(new URL(`../web/${file}`, import.meta.url), 'utf8');
const css = web('style.css'), html = web('index.html');

interface Rule { /** The at-rules around it, from outside in. */ within: string[]; selector: string; body: string }
/** The style sheet without its nesting: each rule with its whole selector and only its own declarations. */
function rulesOf(sheet: string): Rule[] {
  const rules: Rule[] = [], text = sheet.replace(/\/\*.*?\*\//gs, '');
  const read = (from: number, within: string[], selector: string): number => {
    const rule: Rule = { within, selector, body: '' };
    rules.push(rule);
    let start = from, quoted = false;
    for (let i = from; i < text.length; i++) {
      if (text[i] === '"') quoted = !quoted;
      if (quoted) continue;
      if (text[i] === ';') { rule.body += text.slice(start, i + 1).trim(); start = i + 1; }
      if (text[i] === '}') return i;
      if (text[i] !== '{') continue;
      const head = text.slice(start, i).trim();
      if (head.startsWith('@')) i = read(i + 1, [...within, head], selector);
      else i = read(i + 1, within, !selector ? head : head.split(/,(?![^(]*\))/).map((one) => (one.includes('&') ? one.trim().replaceAll('&', selector) : `${selector} ${one.trim()}`)).join(', '));
      start = i + 1;
    }
    return text.length;
  };
  read(0, [], '');
  return rules.filter(({ body }) => body);
}
const rules = rulesOf(css);
/** What is said of exactly this selector, wherever it is said. */
const said = (selector: string) => rules.filter((rule) => rule.selector.split(/,\s+/).includes(selector)).map(({ body }) => body).join('');

type Colours = Record<string, string>;
/** The colour as the screen shows it: `oklch(L% C h)` in red, green and blue from 0 to 1. */
function screenOf(colour: string): number[] {
  const [l, c, h] = /^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/.exec(colour)!.slice(1).map(Number);
  const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
  const [x, y, z] = [.3963377774 * a + .2158037573 * b, -.1055613458 * a - .0638541728 * b, -.0894841775 * a - 1.291485548 * b].map((d) => (l / 100 + d) ** 3);
  return [4.0767416621 * x - 3.3077115913 * y + .2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z, -.0041960863 * x - .7034186147 * y + 1.707614701 * z]
    .map((v) => Math.round(255 * Math.max(0, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)) / 255);
}

/** Every set of colours in the style sheet, laid over the one it changes. */
function themes(): Record<string, Colours> {
  const pairs = (body: string) => [...body.matchAll(/--([\w-]+): light-dark\((oklch\([^)]*\)), (oklch\([^)]*\))\)/g)];
  const [usual, more] = rules.filter(({ selector, body }) => selector === ':root' && body.includes('light-dark(')).map(({ body }) => pairs(body));
  const side = (which: 2 | 3, ...sets: RegExpExecArray[][]): Colours => Object.fromEntries(sets.flat().map((pair) => [pair[1], pair[which]]));
  assert.ok(usual.length >= 10 && more.length >= 9);
  return { light: side(2, usual), dark: side(3, usual), 'light, more contrast': side(2, usual, more), 'dark, more contrast': side(3, usual, more) };
}

function luminance(colour: string): number {
  const [r, g, b] = screenOf(colour).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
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
  assert.match(said(':focus-visible'), /outline: 3px/, 'what has the focus is ringed');
  assert.match(said('.cell.now'), /box-shadow/, 'the sounding neume has a line, not only a tint');
  assert.match(said('.cell.part'), /box-shadow/, 'the repeated part has a line, not only a tint');
  for (const id of ['sign-back', 'sign-on', 'play-here', 'explain']) assert.ok(html.includes(`id="${id}"`), `${id}: the way to a neume without holding it`);
});

test('no heading is cut off, and whatever is pressed shows it', () => {
  // Only the name of the hymn under it is, on the narrowest phones at the largest text; the list has it whole.
  for (const heading of ['#title', '#title.long', '#style', 'h1', 'h2']) {
    assert.ok(said(heading), heading);
    assert.doesNotMatch(said(heading), /ellipsis|line-clamp|nowrap/);
  }
  for (const pressed of ['button:active:enabled', 'button.pressed:enabled', '.cell.pressed']) assert.match(said(pressed), /background/);
  assert.match(said('dialog.whole'), /height: calc\(100% - 1px\)/, 'Android would tell a screen reader wrong places');
  assert.match(said('dialog'), /scroll-padding/, 'what has the focus is not under the heading of its panel');
});

test('the style sheet keeps to its layers, and names each colour once', () => {
  assert.match(css, /@layer reset, base, theme, components, utilities;/);
  for (const { within, selector } of rules) {
    if (within[0] !== '@font-face' && selector) assert.match(within[0] ?? '', /^@layer (reset|base|theme|components|utilities)$/, `${selector} is in no layer, so it would beat them all`);
  }
  const plain = css.replace(/\/\*.*?\*\//gs, '');
  assert.doesNotMatch(plain, /!important/, 'a later layer wins, not a shout');
  for (const { within, selector, body } of rules) if (within[0] !== '@layer theme') assert.doesNotMatch(body, /#[0-9a-f]{3,8}\b|oklch\(/, `${selector} has a colour without a name`);
});

test('the bars of the phone have the colour of the page', () => {
  for (const [theme, file] of [['light', 'values'], ['dark', 'values-night']] as const) {
    const hex = `#${screenOf(themes()[theme].page).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
    const all = [`../android/app/src/main/res/${file}/styles.xml`, '../android/app/src/main/res/values/strings.xml'].map((path) => web(path)).join('');
    assert.ok(all.toLowerCase().includes(hex), `${theme}: ${hex}`);
  }
});
