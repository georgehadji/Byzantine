"""Writes formulas/*.txt: the formulas (θέσεις) that the monastery's own scores use most. See docs/formulas.md.

Needs `pip install pdfminer.six pymupdf fonttools`. Convert the Formula*.doc files of the lists to .docx (`soffice --headless --convert-to docx`),
put the scores in Byzantine notation of Vespers and Orthros (b2*.pdf, b3*.pdf), of the Menaion (b5*.pdf), and the Cherubic and Communion hymns of the
Liturgy (b0*.pdf, b1*.pdf) into another folder, then:
python3 tools/formulas/pick.py <folder with .docx> <folder with .pdf> <the book of Vespers .pdf> <the book of the Liturgy .pdf>

The quick and the slow heirmologic formulas come from the two books alone, the papadic ones from the books and from the lists; see books.py.
A formula that is in formulas/ already keeps its number, by which the app remembers it.
"""
import html
import re
import subprocess
import sys
import zipfile
from collections import Counter, defaultdict
from multiprocessing import Pool
from pathlib import Path

from pdfminer.high_level import extract_pages
from pdfminer.layout import LTChar, LTContainer

from books import frequent, phrases
from ez import FONTS, MOVES, NOTES, follows, key_of, melody, read, step

EACH = 40  # at most, for each ἦχος and kind
LED = 20  # and so many more that a φθορά leads to another scale
ENOUGH = 20  # of a branch: what the pieces do not have is taken from its list up to here
FEWEST = 3  # for a list of its own
SHORTEST = 5  # notes; shorter ones are the ends of others
LONGEST = 24  # for one that rests on a single hymn; longer ones are whole lines of it
HYMNS = {'papadic': 2}  # in how many pieces a formula must stand: the papadic lists name the hymn it comes from, which is one of them
STYLES = {'heirmologic': 168, 'sticheraric': 100}  # beats a minute, as in our hymns
# The kinds that only the books have: the style whose scales and έλξεις they follow, and beats a minute. The quick psalm verses of Β΄ and πλ. Β΄ keep the
# scale of the sticheraric melodies.
MINED = {'syntomon': ('heirmologic', 168), 'slow-heirmologic': ('heirmologic', 120), 'papadic': ('papadic', 92)}
# The share of notes under a γοργόν or its like. Our two styles part here: in Vespers and Orthros, whose files say what they are, it goes
# up to 0.10 in the heirmologic scores and from 0.10 in the sticheraric ones.
ORNATE = 0.105
MODES = ['First Mode', 'Second Mode', 'Third Mode', 'Fourth Mode', 'Plagal First Mode', 'Plagal Second Mode', 'Grave Mode', 'Plagal Fourth Mode']
SYLLABLES = {**dict.fromkeys('¢Þ°', 'τά'), **dict.fromkeys('¤¦à¥»á', 'τα')}  # ¥»á: the accent is free
# The lists: for each kind what stands after the ἦχος in the name of the file.
LISTS = {**{(mode, kind): f'{mode}{letter}' for mode in range(1, 9) for kind, letter in (('heirmologic', 'h'), ('sticheraric', ''), ('papadic', 'p'))},
         (7, 'papadic'): '7pp', **{(mode, 'syntomon'): f'{mode}v' for mode in (2, 5, 6)}}
# The lists for melodies of an ἦχος that have another scale or base, by the names that the theory gives them (`branches` in src/theories/).
BRANCHES = {(1, 'papadic', 'tetraphonic'): ['1t'], (2, 'heirmologic', 'soft'): ['2s'], (2, 'papadic', 'hard'): ['2ph'], (4, 'heirmologic', 'soft'): ['4s'],
            (4, 'papadic', 'legetos'): ['4lp'], (6, 'sticheraric', 'soft'): ['6t'], (7, 'heirmologic', 'protovarys'): ['7r'], (7, 'sticheraric', 'protovarys'): ['7p'],
            (8, 'heirmologic', 'triphonic'): ['8t', '8c']}
# The books print the scale of a μαρτυρία with signs of their own.
KIND_SIGNS = {'di': 'C', 'pa': 'V', 'vou': 'B', 'ga': 'N'}
NOT_PIECES = {'', 'Unknown', 'Father Ephraim'}  # what else stands where the papadic lists name the hymn
MIDDLE = 4  # the step of Δι, in the middle of the voice
OUT = Path(__file__).parents[2] / 'formulas'
GONE = '# the highest number that was ever given: '  # written when its formula is no longer chosen, so that no other one gets it


def listed(path):
    """Every formula of a list, as read, with the hymn it was found in, which only the papadic lists name. What stands to the right is a variant of a part, and left out."""
    xml = re.sub(r'<w:txbxContent>[\s\S]*?</w:txbxContent>', '', zipfile.ZipFile(path).read('word/document.xml').decode())
    for paragraph in re.findall(r'<w:p[ >][\s\S]*?</w:p>', xml):
        parts = [[]]
        hymns = Counter(html.unescape(hymn) for hymn in re.findall(r'<w:ins [^>]*w:author="([^"]*)"', paragraph)).most_common(1)
        for run in re.findall(r'<w:r[ >][\s\S]*?</w:r>', paragraph):
            name = re.search(r'w:ascii="([^"]*)"', run)
            font = name.group(1).split(';')[0].replace(' ', '') if name else ''
            for symbol_font, code, text, tab in re.findall(r'<w:sym w:font="([^"]*)" w:char="(\w+)"/>|<w:t(?: [^>]*)?>([^<]*)</w:t>|(<w:tab/>)', run):
                if tab:
                    parts.append([])
                elif code:
                    parts[-1].append((FONTS.get(symbol_font.split(';')[0].replace(' ', ''), '?'), chr(int(code, 16) & 0xFF)))
                elif font in FONTS:
                    parts[-1] += [(FONTS[font], key_of(c)) for c in html.unescape(text)]
                elif font == 'EZOmega':
                    parts[-1] += [('', c) for c in html.unescape(text) if c in SYLLABLES]
        line = next((read(part) for part in parts if any(font for font, _ in part)), [])
        if len(line) > 2 and 'note' in line[0] and 'note' in line[-1] and not any('note' in item for item in line[1:-1]) and follows(line):
            yield line, hymns[0][0] if hymns else ''


def scored(path):
    """A score: its name, ἦχος and style, the phrases between two μαρτυρίες, and how many of these there are with those that could not be read."""
    signs, headings = [], set()
    for page in extract_pages(path, laparams=None):
        chars, letters, todo = [], '', [page]
        while todo:
            for item in todo.pop():
                if isinstance(item, LTContainer):
                    todo.append(item)
                elif isinstance(item, LTChar) and item.fontname.split('+')[-1] in FONTS:
                    chars += [item] if item.size > 14 else []
                elif isinstance(item, LTChar):
                    letters += item.get_text()
        headings |= set(re.findall(r'(?:Plagal )?(?:First|Second|Third|Fourth|Grave) Mode', letters))
        # A PDF does not keep the order of typing, so by lines, then from left to right.
        line, lines = 0, {}
        heights = sorted({round(c.y0, 1) for c in chars}, reverse=True)
        for above, height in zip([None, *heights], heights):
            line += above is not None and above - height > 12
            lines[height] = line
        chars.sort(key=lambda c: (lines[round(c.y0, 1)], round(c.x0, 1)))
        signs += read([(FONTS[c.fontname.split('+')[-1]], key_of(c.get_text()[0])) for c in chars])
    at = [i for i, item in enumerate(signs) if 'note' in item]
    pieces = [signs[a:b + 1] for a, b in zip(at, at[1:]) if b - a > 1]
    phrases = [piece for piece in pieces if follows(piece)]
    notes = [division for phrase in phrases for at, _, division in melody(phrase) if at != 'rest']
    style = 'sticheraric' if sum(map(bool, notes)) > ORNATE * len(notes) else 'heirmologic'
    name = Path(path).name
    if name[1] in '01':
        style = 'papadic'  # whatever the measure says: these are slow, and some are plain
    # The first digit after the 2 of Vespers or the 3 of Orthros is the ἦχος; elsewhere the heading says it. A file with several ἦχοι is left out.
    mode = int(name[2]) if name[1] in '23' else MODES.index(*headings) + 1 if len(headings) == 1 else 0
    return name, mode, style, phrases, len(pieces)


def led(line):
    """The phrase with a φθορά over its first μαρτυρία on the first neume, if the melody still stands there. The one over the last belongs to what follows."""
    out = [{**item, 'signs': list(item['signs'])} if 'name' in item else item for item in line]
    sign, at = line[0].get('phthora'), step(line[0]['note'])
    for item in out:
        if 'name' in item:
            if sign and MOVES[item['name']] == [0]:
                item['signs'].append(sign)
                sign = None
            elif sign:
                return None
            at += sum(MOVES[item['name']])
            item['signs'] = ['@enharmonic:zo' if s == '@enharmonic:ga' and at % 7 == 6 else s for s in item['signs']]  # there it only lowers the Ζω
    return out


def leads(line):
    return any(sign[0] == '@' for item in line for sign in item.get('signs', []))


def place(item):
    """A μαρτυρία with the sign that tells its scale."""
    return item['note'].rstrip(",'"), item.get('sign', KIND_SIGNS.get(item.get('kind')))


def seen(formulas, scores):
    """For each formula the files in which it ends a phrase. Of several that end at one place the longest one counts."""
    by_end = defaultdict(list)
    for tune in formulas:
        for octave in (-7, 0, 7):
            moved = tuple((at if at == 'rest' else at + octave, *time) for at, *time in tune)
            by_end[moved[-3:]].append((moved, tune))
    for ends in by_end.values():
        ends.sort(key=lambda end: -len(end[0]))
    found = defaultdict(list)
    for name, phrases in scores:
        for phrase in phrases:
            for end in range(3, len(phrase) + 1):
                if end < len(phrase) and phrase[end - 1][1] < 2:
                    continue  # the voice rests only at a μαρτυρία or on a long note
                tune = next((tune for moved, tune in by_end[phrase[end - 3:end]] if phrase[max(0, end - len(moved)):end] == moved), None)
                if tune:
                    found[tune].append(name)
    return found


def in_reach(line):
    """The first and the last note of a formula. The lists print one μαρτυρία for the low Ζω and the high one, so the other end tells which it is, or else how high the melody lies."""
    start, end = line[0]['note'], line[-1]['note']
    steps = [at for at, *_ in melody(line) if at != 'rest']
    if start == 'zo' and (end != 'zo' and steps[-1] - step(end) == 7 or end == 'zo' and sum(steps) / len(steps) > MIDDLE + 3.5):
        start, steps = 'zo,', [at - 7 for at in steps]
    return start, name_of(steps[-1]) if end == 'zo' else end


def written(line):
    """The formula in the notation of scores/, with τα for its syllables."""
    def token(item):
        return '+'.join([f"rest{item['rest']}", *item.get('signs', [])]) if 'rest' in item else '+'.join([item['name'], *dict.fromkeys(item['signs'])])
    neumes = [item for item in line[1:-1] if item.get('name') != 'stavros' and 'name' in item]
    syllables = [SYLLABLES[item['under'][0]] if item['under'] else '_' for item in neumes]
    start, end = in_reach(line)
    return f"{start} | {' '.join(map(token, line[1:-1]))} [{end}] | {' '.join(syllables)}"


def mined(start, neumes):
    """The same for a phrase of the books, whose words are printed without accents."""
    def token(item):
        return '+'.join([f"rest{item['rest']}", *item.get('signs', [])]) if 'rest' in item else '+'.join([item['name'], *dict.fromkeys(item['signs'])])
    syllables = ['_' if i and goes_on or item['name'] == 'kentimata' else 'τα' for i, (item, goes_on) in enumerate(neumes) if 'name' in item and item['name'] != 'stavros']
    return f"{name_of(start)} | {' '.join(token(item) for item, _ in neumes)} [{{}}] | {' '.join(syllables)}"


def name_of(at):
    return NOTES[at % 7] + ("'" * (at // 7) if at >= 0 else ',' * -(at // 7))


def numbers():
    """The number of every formula that is in formulas/ now: {(mode, name of the table): {formula: number}}."""
    out = {}
    for file in OUT.glob('*.txt'):
        mode, kind = re.match(r'mode(\d)-(.*)', file.stem).groups()
        text = file.read_text()
        rows = [line.split(' | ', 2) for line in text.split('\n') if re.match(r'\d+ \| ', line)]
        out[int(mode), kind] = {formula: int(number) for number, _, formula in rows}
        gone = re.search(f'^{GONE}(\\d+)$', text, re.M)
        if gone:  # under a name that no formula has
            out[int(mode), kind][GONE] = int(gone.group(1))
    return out


def agrees(ours, printed):
    """Whether the sign of a μαρτυρία is the one that the theory gives there. Under some low letters there is none."""
    return ours[-1] == {'@soft:ke': 'r'}.get(printed, printed[-1:]) or not printed


def table(mode, kind, branch, origin, style, tempo, rows, old):
    """Writes one file. A row is its count, in how many pieces, the formula, and the signs of its two μαρτυρίες if they must be as in our theory."""
    name = f'{kind}-{branch}' if branch else kind
    rows = sorted(rows, key=lambda row: (-row[0], old.get(row[2], 1000)))
    free = iter(range(max(old.values(), default=0) + 1, 1000))
    head = ['# Made by tools/formulas/pick.py; see docs/formulas.md.', f'mode: {mode}', f'kind: {kind}', f'origin: {origin}', f'style: {style}', *[f'branch: {branch}'] * bool(branch), f'tempo: {tempo}', '---',
            '# number | times pieces | from | neumes | syllables']
    # The engine cannot divide every beat that is printed.
    trial = '\n'.join(head + [f'{i} | {times} {pieces} | {formula}' for i, (times, pieces, formula, _) in enumerate(rows, 1)])
    played = subprocess.run(['node', '--no-warnings', Path(__file__).with_name('playable.ts')], input=trial, stdout=subprocess.PIPE, text=True, check=True).stdout
    good = []
    for i, *signs in map(str.split, played.splitlines()):
        row = rows[int(i) - 1]
        if row[3] is None or all(map(agrees, signs, row[3])):
            good.append(row)
    told, rows = len(rows), good
    lost = old.keys() - {row[2] for row in rows} - {GONE}
    if lost:
        print(mode, name, 'no longer chosen:', *lost, sep='\n  ')
    if len(rows) < FEWEST:
        return print(mode, name, 'too few:', len(rows), 'of', told)
    given = [old.get(formula) or next(free) for _, _, formula, _ in rows]
    highest = max([*given, *old.values()])
    gone = [f'{GONE}{highest}'] * (highest > max(given))
    (OUT / f'mode{mode}-{name}.txt').write_text('\n'.join(head + gone + [f'{number} | {times} {pieces} | {formula}' for number, (times, pieces, formula, _) in zip(given, rows)]) + '\n')
    print(mode, name, len(rows), 'of', told, 'with a φθορά', sum('@' in row[2] for row in rows), [row[0] for row in rows])


def from_list(paths, kind, scores, old, known=(), away=False, branch=False, room=EACH, enough=0):
    """The formulas of some lists that the scores use most, as rows of a table. None is the end of another, or of a known melody. With `away` those that
    a φθορά leads to another scale. For a branch only the phrases count that stand between μαρτυρίες of its scale. What the scores do not have is added until there are `enough`. Those in `old` come first: they keep their place."""
    lines, hymns = {}, defaultdict(list)
    for path in paths:
        for line, hymn in listed(path):
            if hymn not in NOT_PIECES:
                hymns[hymn].append(line)
            if away:
                line = led(line)
                if not line or not leads(line):
                    continue
            tune = melody(line, away)
            if tune not in lines or written(line) in old:  # of several spellings the one that is there already, or the first
                lines[tune] = line
    places = {place(end) for line in lines.values() for end in (line[0], line[-1])}
    pieces = [(name, phrases) for name, _, _, phrases, _ in scores] + list(hymns.items())
    if branch:
        pieces = [(name, [line for line in phrases if {place(line[0]), place(line[-1])} <= places]) for name, phrases in pieces]
    tunes = [(name, [melody(line, away) for line in (map(led, phrases) if away else phrases) if line]) for name, phrases in pieces]
    found = seen(lines, tunes)
    for tune in [tune for tune, line in lines.items() if tune not in found and written(line) in old]:  # a longer one took its places
        found |= seen([tune], tunes)
    few = kind == 'papadic' and (away or branch)  # so few of these stand in two hymns that one is enough
    if enough and not few:
        found |= {tune: [] for tune in lines if tune not in found}
    closing = Counter(tune[-SHORTEST:] for tune in lines)  # of those found equally often, first those that close as many others do
    chosen, rows = list(known), []
    for tune, names in sorted(found.items(), key=lambda item: (written(lines[item[0]]) not in old, len(set(item[1])) < 2, -len(item[1]), -closing[item[0][-SHORTEST:]])):
        line = lines[tune]
        sung = [item for item in line if 'name' in item]
        if any('endofonon' in item['signs'] for item in sung) or leads(line) != away:
            continue  # our font cannot draw it
        if any('phthora' in item for item in line[:1] + line[-1:]) and not away:
            continue
        if any(sum('gorgon' in sign for sign in item['signs']) > 1 or sum('@' in sign for sign in item['signs']) > 1 for item in sung):
            continue  # our notation has no place for two on one neume
        if len([1 for at, *_ in tune if at != 'rest']) < SHORTEST or len(set(names)) < HYMNS.get(kind, 1) and names and not few or not sung[0]['under']:
            continue
        if few and len(set(names)) < 2 and len(tune) > LONGEST or not names and len(rows) >= enough:
            continue
        if any(tune[-len(t):] == t or t[-len(tune):] == tune for t in chosen):
            continue  # the end of one that is there already
        chosen.append(tune)
        rows.append((len(names), len(set(names)), written(line), (line[0]['sign'], line[-1]['sign']) if away or branch else None))
        if len(chosen) >= room:
            break
    return rows


def main(lists, pdfs, *books):
    files = [str(f) for f in sorted(Path(pdfs).glob('b[01235]*.pdf')) if f.read_bytes()[:4] == b'%PDF']
    with Pool() as pool:
        scores = pool.map(scored, files, chunksize=4)
    print(f'{sum(len(s[3]) for s in scores)} of {sum(s[4] for s in scores)} phrases lead to their μαρτυρία')
    pieces = phrases(books)
    print(f'{sum(line is not None for *_, found in pieces for line in found)} of {sum(len(found) for *_, found in pieces)} in the books')
    choose(lists, scores, pieces)


def choose(lists, scores, pieces):
    scores = scores + [(name, mode, kind, [line for line in found if line], len(found)) for name, kind, mode, found in pieces]
    OUT.mkdir(exist_ok=True)
    old = numbers()
    for file in OUT.glob('*.txt'):
        file.unlink()

    def paths(names):
        return [Path(lists) / f'Formula{name}.docx' for name in names]

    for mode in range(1, 9):
        for kind, (style, tempo) in {**{style: (style, tempo) for style, tempo in STYLES.items()}, **MINED}.items():
            rows, tunes, own = [], [], [score for score in scores if score[1:3] == (mode, kind)]
            if kind in MINED:
                for tune, names, places in frequent([piece for piece in pieces if piece[1:3] == (kind, mode)], EACH, SHORTEST):
                    formula, _ = Counter(mined(*place) for place in places).most_common(1)[0]  # the usual spelling
                    tunes.append(tune)
                    rows.append((len(names), len(set(names)), formula.format(name_of(tune[-1][0])), None))
            if (mode, kind) in LISTS:
                verses = kind == 'syntomon'  # the monastery's own stand in one file with the hymns between them
                counted = [score for score in scores if score[1] == mode and score[2] != 'papadic'] if verses else own
                numbered = old.get((mode, kind), {})
                rows += from_list(paths([LISTS[mode, kind]]), kind, counted, numbered, tunes, branch=verses)
                rows += from_list(paths([LISTS[mode, kind]]), kind, counted, numbered, away=True, branch=verses, room=LED)
            if len(rows) >= FEWEST:
                table(mode, kind, '', 'lists' if kind not in MINED else 'both' if (mode, kind) in LISTS else 'books', 'sticheraric' if kind == 'syntomon' and mode in (2, 6) else style, tempo, rows, old.get((mode, kind), {}))
            for (_, _, branch), names in ((key, names) for key, names in BRANCHES.items() if key[:2] == (mode, kind)):
                numbered = old.get((mode, f'{kind}-{branch}'), {})
                rows = [row for away in (False, True) for row in from_list(paths(names), kind, own, numbered, away=away, branch=True, room=LED if away else EACH, enough=0 if away else ENOUGH)]
                table(mode, kind, branch, 'lists', style, tempo, rows, numbered)


if __name__ == '__main__':
    main(*sys.argv[1:])
