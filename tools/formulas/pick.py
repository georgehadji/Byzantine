"""Writes formulas/*.txt: the formulas (θέσεις) that the monastery's own scores use most. See docs/formulas.md.

Needs `pip install pdfminer.six`. Convert the Formula*.doc files of FormulaWord.rar to .docx (`soffice --headless --convert-to docx`),
put the scores in Byzantine notation of Vespers and Orthros (b2*.pdf, b3*.pdf) and of the Menaion (b5*.pdf) into another folder, then:
python3 tools/formulas/pick.py <folder with .docx> <folder with .pdf>
"""
import html
import re
import sys
import zipfile
from collections import defaultdict
from multiprocessing import Pool
from pathlib import Path

from pdfminer.high_level import extract_pages
from pdfminer.layout import LTChar, LTContainer

from ez import FONTS, follows, key_of, melody, read

EACH = 8  # formulas for each ἦχος and style
SHORTEST = 5  # notes; shorter ones are the ends of others
HYMNS = 2  # in how many files a formula must stand
STYLES = {'heirmologic': 168, 'sticheraric': 100}  # beats a minute, as in our hymns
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
        return f"rest{item['rest']}" if 'rest' in item else '+'.join([item['name'], *dict.fromkeys(item['signs'])])
    neumes = [item for item in line[1:-1] if item.get('name') != 'stavros' and 'name' in item]
    syllables = [SYLLABLES[item['under'][0]] if item['under'] else '_' for item in neumes]
    return f"{line[0]['note']} | {' '.join(map(token, line[1:-1]))} [{line[-1]['note']}] | {' '.join(syllables)}"


def main(lists, pdfs):
    files = [str(f) for f in sorted(Path(pdfs).glob('b[235]*.pdf')) if f.read_bytes()[:4] == b'%PDF']
    with Pool() as pool:
        scores = pool.map(scored, files, chunksize=4)
    print(f'{sum(len(s[3]) for s in scores)} of {sum(s[4] for s in scores)} phrases lead to their μαρτυρία')
    OUT.mkdir(exist_ok=True)
    for mode in range(1, 9):
        for style, tempo in STYLES.items():
            path = Path(lists) / f"Formula{mode}{'h' if style == 'heirmologic' else ''}.docx"
            lines = {}
            for line in listed(path):
                lines.setdefault(melody(line), line)
            own = [s for s in scores if s[1:3] == (mode, style)]
            found = seen(lines, own)
            chosen = []
            for tune, names in sorted(found.items(), key=lambda item: -len(item[1])):
                line = lines[tune]
                sung = [item for item in line if 'name' in item]
                if any('phthora' in item or 'endofonon' in item.get('signs', []) for item in line):
                    continue  # for a later step: they lead out of the ἦχος, or our font cannot draw them
                if len([1 for at, *_ in tune if at != 'rest']) < SHORTEST or len(set(names)) < HYMNS or not sung[0]['under']:
                    continue
                if any(tune[-len(t):] == t or t[-len(tune):] == tune for t in chosen):
                    continue  # the end of one that is there already
                chosen.append(tune)
                if len(chosen) == EACH:
                    break
            rows = [f'{len(found[t])} {len(set(found[t]))} | {written(lines[t])}' for t in chosen]
            head = ['# Made by tools/formulas/pick.py; see docs/formulas.md.', f'mode: {mode}', f'style: {style}', f'tempo: {tempo}', '---',
                    '# times scores | from | neumes | syllables']
            (OUT / f'mode{mode}-{style}.txt').write_text('\n'.join(head + rows) + '\n')
            print(mode, style, len(lines), 'listed', len(own), 'scores', len(rows), 'chosen', [len(found[t]) for t in chosen])


if __name__ == '__main__':
    main(*sys.argv[1:])
