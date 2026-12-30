"""Writes formulas/*.txt: the formulas (θέσεις) that the monastery's own scores use most. See docs/formulas.md.

Needs `pip install pdfminer.six pymupdf fonttools`. Convert the Formula*.doc files of FormulaWord.rar to .docx (`soffice --headless --convert-to docx`),
put the scores in Byzantine notation of Vespers and Orthros (b2*.pdf, b3*.pdf) and of the Menaion (b5*.pdf) into another folder, then:
python3 tools/formulas/pick.py <folder with .docx> <folder with .pdf> <the book of Vespers .pdf> <the book of the Liturgy .pdf>

The quick, the slow heirmologic and the papadic formulas come from the two books alone; see books.py.
"""
import html
import re
import sys
import zipfile
from collections import Counter, defaultdict
from multiprocessing import Pool
from pathlib import Path

from pdfminer.high_level import extract_pages
from pdfminer.layout import LTChar, LTContainer

from books import frequent, phrases
from ez import FONTS, NOTES, follows, key_of, melody, read

EACH = 16  # at most, for each ἦχος and kind
FEWEST = 3  # for a list of its own
SHORTEST = 5  # notes; shorter ones are the ends of others
HYMNS = 2  # in how many files a formula must stand
STYLES = {'heirmologic': 168, 'sticheraric': 100}  # beats a minute, as in our hymns
# The kinds that only the books have: the style whose scales and έλξεις they follow, and beats a minute. The quick psalm verses of Β΄ and πλ. Β΄ keep the
# scale of the sticheraric melodies.
MINED = {'syntomon': ('heirmologic', 168), 'slow-heirmologic': ('heirmologic', 120), 'papadic': ('papadic', 92)}
# The share of notes under a γοργόν or its like. Our two styles part here: in Vespers and Orthros, whose files say what they are, it goes
# up to 0.10 in the heirmologic scores and from 0.10 in the sticheraric ones.
ORNATE = 0.105
MODES = ['First Mode', 'Second Mode', 'Third Mode', 'Fourth Mode', 'Plagal First Mode', 'Plagal Second Mode', 'Grave Mode', 'Plagal Fourth Mode']
SYLLABLES = {**dict.fromkeys('¢Þ°', 'τά'), **dict.fromkeys('¤¦à¥»á', 'τα')}  # ¥»á: the accent is free
OUT = Path(__file__).parents[2] / 'formulas'


def listed(path):
    """Every formula of a list, as read. What stands to the right of it is a variant of a part, and left out."""
    xml = re.sub(r'<w:txbxContent>[\s\S]*?</w:txbxContent>', '', zipfile.ZipFile(path).read('word/document.xml').decode())
    for paragraph in re.findall(r'<w:p[ >][\s\S]*?</w:p>', xml):
        parts = [[]]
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
            yield line


def scored(path):
    """A score: its name, ἦχος and style, the melodies between two μαρτυρίες, and how many of these there are with those that could not be read."""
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
    phrases = [melody(piece) for piece in pieces if follows(piece)]
    notes = [division for phrase in phrases for at, _, division in phrase if at != 'rest']
    style = 'sticheraric' if sum(map(bool, notes)) > ORNATE * len(notes) else 'heirmologic'
    name = Path(path).name
    # The first digit after the 2 of Vespers or the 3 of Orthros is the ἦχος; elsewhere the heading says it. A file with several ἦχοι is left out.
    mode = int(name[2]) if name[1] in '23' else MODES.index(*headings) + 1 if len(headings) == 1 else 0
    return name, mode, style, phrases, len(pieces)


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
    for name, _, _, phrases, _ in scores:
        for phrase in phrases:
            for end in range(3, len(phrase) + 1):
                if end < len(phrase) and phrase[end - 1][1] < 2:
                    continue  # the voice rests only at a μαρτυρία or on a long note
                tune = next((tune for moved, tune in by_end[phrase[end - 3:end]] if phrase[max(0, end - len(moved)):end] == moved), None)
                if tune:
                    found[tune].append(name)
    return found


def written(line):
    """The formula in the notation of scores/, with τα for its syllables."""
    def token(item):
        return '+'.join([f"rest{item['rest']}", *item.get('signs', [])]) if 'rest' in item else '+'.join([item['name'], *dict.fromkeys(item['signs'])])
    neumes = [item for item in line[1:-1] if item.get('name') != 'stavros' and 'name' in item]
    syllables = [SYLLABLES[item['under'][0]] if item['under'] else '_' for item in neumes]
    return f"{line[0]['note']} | {' '.join(map(token, line[1:-1]))} [{line[-1]['note']}] | {' '.join(syllables)}"


def mined(start, neumes):
    """The same for a phrase of the books, whose words are printed without accents."""
    def token(item):
        return '+'.join([f"rest{item['rest']}", *item.get('signs', [])]) if 'rest' in item else '+'.join([item['name'], *dict.fromkeys(item['signs'])])
    syllables = ['_' if i and goes_on or item['name'] == 'kentimata' else 'τα' for i, (item, goes_on) in enumerate(neumes) if 'name' in item and item['name'] != 'stavros']
    return f"{name_of(start)} | {' '.join(token(item) for item, _ in neumes)} [{{}}] | {' '.join(syllables)}"


def name_of(at):
    return NOTES[at % 7] + ("'" * (at // 7) if at >= 0 else ',' * -(at // 7))


def table(mode, kind, style, tempo, rows):
    """Writes one file. A row is its count, in how many pieces, and the formula."""
    rows = sorted(rows, key=lambda row: -row[0])
    head = ['# Made by tools/formulas/pick.py; see docs/formulas.md.', f'mode: {mode}', f'kind: {kind}', f'style: {style}', f'tempo: {tempo}', '---',
            '# times pieces | from | neumes | syllables']
    (OUT / f'mode{mode}-{kind}.txt').write_text('\n'.join(head + [f'{times} {pieces} | {formula}' for times, pieces, formula in rows]) + '\n')
    print(mode, kind, len(rows), 'chosen', [row[0] for row in rows])


def main(lists, pdfs, *books):
    files = [str(f) for f in sorted(Path(pdfs).glob('b[235]*.pdf')) if f.read_bytes()[:4] == b'%PDF']
    with Pool() as pool:
        scores = pool.map(scored, files, chunksize=4)
    print(f'{sum(len(s[3]) for s in scores)} of {sum(s[4] for s in scores)} phrases lead to their μαρτυρία')
    pieces = phrases(books)
    print(f'{sum(line is not None for *_, found in pieces for line in found)} of {sum(len(found) for *_, found in pieces)} in the books')
    scores += [(name, mode, kind, [melody(line) for line in found if line], len(found)) for name, kind, mode, found in pieces]
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob('*.txt'):
        old.unlink()
    for mode in range(1, 9):
        for style, tempo in STYLES.items():
            path = Path(lists) / f"Formula{mode}{'h' if style == 'heirmologic' else ''}.docx"
            lines = {}
            for line in listed(path):
                lines.setdefault(melody(line), line)
            found = seen(lines, [s for s in scores if s[1:3] == (mode, style)])
            chosen = []
            for tune, names in sorted(found.items(), key=lambda item: -len(item[1])):
                line = lines[tune]
                sung = [item for item in line if 'name' in item]
                if any('phthora' in item or 'endofonon' in item.get('signs', []) for item in line):
                    continue  # for a later step: they lead out of the ἦχος, or our font cannot draw them
                if any(sum('gorgon' in sign for sign in item['signs']) > 1 for item in sung):
                    continue  # our notation has no place for two on one neume
                if len([1 for at, *_ in tune if at != 'rest']) < SHORTEST or len(set(names)) < HYMNS or not sung[0]['under']:
                    continue
                if any(tune[-len(t):] == t or t[-len(tune):] == tune for t in chosen):
                    continue  # the end of one that is there already
                chosen.append(tune)
                if len(chosen) == EACH:
                    break
            table(mode, style, style, tempo, [(len(found[t]), len(set(found[t])), written(lines[t])) for t in chosen])
        for kind, (style, tempo) in MINED.items():
            rows = []
            for tune, names, places in frequent([piece for piece in pieces if piece[1:3] == (kind, mode)], EACH, SHORTEST):
                formula, _ = Counter(mined(*place) for place in places).most_common(1)[0]  # the usual spelling
                rows.append((len(names), len(set(names)), formula.format(name_of(tune[-1][0]))))
            if len(rows) >= FEWEST:
                table(mode, kind, 'sticheraric' if kind == 'syntomon' and mode in (2, 6) else style, tempo, rows)


if __name__ == '__main__':
    main(*sys.argv[1:])
