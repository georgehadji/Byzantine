// Some facts must be written twice, because an Android file, a style sheet, a website or a page for people cannot ask the
// program. Here each of them is compared with its home; docs/architecture.md says where that is.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { INSTRUMENTS } from '../src/instruments.ts';
import type { Label } from '../src/label.ts';
import { parseScore } from '../src/neumes.ts';
import { NOTE_NAMES } from '../src/notes.ts';
import { BASELINE, LINE_HEIGHT } from '../src/reader/lines.ts';
import { STRIDE } from '../src/reader/network.ts';
import { WEIGHTS } from '../src/reader/weights.ts';
import { committee } from '../src/theories/committee.ts';
import { el } from '../web/words/el.ts';
import { en } from '../web/words/en.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path: string) => readFileSync(join(root, path), 'utf8');
/** The one place of a text where this is found. */
const found = (path: string, what: RegExp) => {
  const all = [...read(path).matchAll(new RegExp(what, `${what.flags}g`))].map((m) => m[1]);
  assert.equal(new Set(all).size, 1, `${what} in ${path}: ${all}`);
  return all[0];
};

const ANDROID = 'android/app/src/main', JAVA = `${ANDROID}/java/io/github/georgehadji/byzantine`, WORKFLOW = '.github/workflows/android.yml';
const SITE = { en: 'site/index.html', el: 'site/el/index.html' };

test('the app has one name in each language', () => {
  for (const [folder, { page }] of [['values', en], ['values-el', el]] as const) assert.equal(found(`${ANDROID}/res/${folder}/strings.xml`, /name="app_name">([^<]*)</), page.app);
  assert.equal(found('web/index.html', /<title>([^<]*)</), en.page.app);
  assert.equal(found(WORKFLOW, /--title "(\S+) /), en.page.app);
  for (const [language, { page }] of [['en', en], ['el', el]] as const) assert.equal(found(SITE[language], /<h1[^>]*><span[^>]*>([^<]*)</), page.app);
});

test('an installed app, GitHub and the website mean the same file', () => {
  const name = found(`${JAVA}/UpdateFile.java`, /NAME = "([^"]*)"/), folder = found('android/app/build.gradle', /'(https:\/\/[^']*\/)'/);
  assert.equal(found(WORKFLOW, /([\w-]+\.apk) version\.json --repo/), name);
  for (const page of Object.values(SITE)) assert.equal(found(page, /href="(https:[^"]*\.apk)"/), folder + name);
});

test('the shell can show every kind of file that the app is built of', () => {
  const out = mkdtempSync(join(tmpdir(), 'byzantine-'));
  try {
    execFileSync(process.execPath, ['--no-warnings', join(root, 'web/build.ts'), out]);
    const kinds = new Set(readdirSync(out, { recursive: true, withFileTypes: true }).filter((file) => file.isFile()).map(({ name }) => extname(name).slice(1)));
    const types = /TYPES = Map\.of\(([^;]*)\);/.exec(read(`${JAVA}/Assets.java`))![1];
    const known = [...types.matchAll(/"([^"]*)", "[^"]*"/g)].map(([, kind]) => kind);
    for (const kind of kinds) assert.ok(known.includes(kind), kind);
  } finally {
    rmSync(out, { recursive: true });
  }
});

test('the first line of the page reads the choices where they are kept', () => {
  assert.equal(found('web/index.html', /localStorage\.(\w+)/), found('web/choices.ts', /localStorage\.[gs]etItem\('(\w+)'/));
});

test('the app and the website have the same fonts, for the same letters', () => {
  const files = (dir: string) => readdirSync(join(root, dir)).filter((name) => /\.woff2$|OFL\.txt$/.test(name));
  const copies = [...files('web/fonts/gfs').map((name) => [`gfs/${name}`, name]), ...files('web/fonts/noto').map((name) => [`noto/${name}`, `noto-${name}`])];
  assert.deepEqual(copies.map(([, copy]) => copy).sort(), files('site/fonts').sort());
  for (const [name, copy] of copies) assert.ok(readFileSync(join(root, 'web/fonts', name)).equals(readFileSync(join(root, 'site/fonts', copy))), copy);
  /** The letters of each part of a font, such as `greek-ext`. */
  const letters = [read('web/style.css'), read('site/style.css')].flatMap((css) =>
    [...css.matchAll(/url\(fonts\/[\w/]*?(?:didot-|noto[/-])([a-z-]+?)(?:-\d+)?\.woff2\); unicode-range: ([^;]*);/g)].map(([, part, range]) => `${part}: ${range}`));
  assert.equal(letters.length, 2 * copies.filter(([name]) => name.endsWith('.woff2')).length);
  assert.equal(new Set(letters).size, 3);
});

test('the website lays things on the colours of the app\'s page', () => {
  // test/accessibility.test.ts compares Android's with the page's.
  const [light, dark] = ['light', 'dark'].map((time) => found(`${ANDROID}/res/values/strings.xml`, new RegExp(`name="page_${time}">([^<]*)<`)).toLowerCase());
  assert.deepEqual([...read('site/style.css').matchAll(/--desk: ([^;]*);/g)].flatMap(([, value]) => value.match(/#\w{6}/g)), [light, dark]);
});

test('the reader is trained on lines as the app cuts them, for the signs it knows', () => {
  assert.equal(found('tools/train-reader/train.py', /^HEIGHT, WIDTH, BASELINE = (.*)$/m).replace(/ \d+,/, ''), `${LINE_HEIGHT}, ${BASELINE}`);
  assert.equal(Number(found('tools/train-reader/model.py', /^STRIDE = (\d+)$/m)), STRIDE);
  assert.deepEqual(found('tools/train-reader/model.py', /CLASSES = """([^"]*)"""/).split(/\s+/), WEIGHTS.classes);
});

test('docs/theory.md has the scales that are played', () => {
  const rows = [...read('docs/theory.md').matchAll(/^\| [^|]* \| (\S+) \| ((?:\d+ ){6}\d+) \|/gm)].map(([, from, steps]) => `${from} ${steps}`);
  const played = Object.values(committee.scales).map(({ from, steps }) => `${el.notes[from]} ${steps.join(' ')}`);
  assert.deepEqual(rows.sort(), played.sort());
  assert.equal(NOTE_NAMES.length, 7);
});

test('the website tells of the app as it is', () => {
  const voices = Object.entries(INSTRUMENTS).flatMap(([name, instrument]) => ('label' in instrument ? [[name, instrument.label] as [string, Label]] : []));
  const melodies = readdirSync(join(root, 'scores')).map((file) => parseScore(read(`scores/${file}`))).filter(({ practice, apichima }) => !practice && !apichima).length;
  const android = { 29: '10', 30: '11', 31: '12', 33: '13', 34: '14', 35: '15', 36: '16' }[found('android/app/build.gradle', /minSdk = (\d+)/)];
  const NUMBERS = { en: ['five', 'six', 'seven', 'eight', 'nine', 'ten'], el: ['πέντε', 'έξι', 'επτά', 'οκτώ', 'εννέα', 'δέκα'] };
  for (const language of ['en', 'el'] as const) {
    const page = read(SITE[language]);
    const offered = [...page.matchAll(/name="voice" value="(\w+)"[^>]*><span>([^<]*)</g)].map(([, name, label]) => [name, label]);
    assert.deepEqual(offered.sort(), voices.map(([name, label]) => [name, label[language]]).sort());
    const counted = [...page.matchAll(language === 'en' ? /(\S+) voices and instruments/g : /(\S+) φωνές και όργανα/g)].map(([, number]) => number.toLowerCase());
    assert.ok(counted.length > 2);
    for (const number of counted) assert.equal(number, NUMBERS[language][voices.length - 5]);
    assert.equal(Number(found(SITE[language], language === 'en' ? /(\d+) melodies/ : /(\d+) μέλη/)), melodies);
    assert.equal(found(SITE[language], /Android (\d+)/), android);
  }
  assert.deepEqual(readdirSync(join(root, 'site/audio')).sort(), voices.map(([name]) => `${name}.mp3`).sort());
});
