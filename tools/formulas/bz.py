"""Reads a PDF set in the BZ fonts (BZByzantina, BZLoipa, BZFthores) as the neume names of src/neumes.ts, with the words under them.

Needs `pip install pymupdf fonttools`. A PDF keeps where each sign stands, not what it belongs to, so a sign goes to the neume that its ink is
over, under or nearest to. The μαρτυρίες then tell whether a line was read well: see `phrases` in books.py.
"""
import io
from concurrent.futures import ProcessPoolExecutor

import pymupdf
from fontTools.ttLib import TTFont

from ez import MOVES, NOTES

NEUMES, LOIPA, FTHORES = 'BZByzantina', 'BZLoipa', 'BZFthores'
HEADING, WORDS = 'MKIson2', 'GFSDidot'
HEADINGS = (HEADING, 'BZIson')  # another name of the same font
SIZE = 15  # points; smaller neumes stand in footnotes


def table(font, text):
    return {(font, int(key, 16)): value.split('+') for key, value in (entry.split() for entry in text.split('|'))}


BASES = table(NEUMES, '''6a apostrophos|73 oligon|61 ison|6b elafron|27 yporroi|76 oligon-kentimata|63 kentimata-oligon|ce kentimata-oligon|78 kentimata|
68 synecheia-elafron|53 petasti|64 oligon-kentima|66 oligon-kentima-above|a2 oligon-kentima|5f ison-kentimata|2d apostrophos-kentimata|44 petasti-oligon|
41 petasti-ison|4a petasti-apostrophos|6c elafron-apostrophos|67 oligon-ypsili-right|46 petasti-kentima-above|3b chamili|47 petasti-ypsili-right|
7a kentimata-oligon+antikenoma+apli|4b petasti-elafron|3d apostrophos-syndesmos|56 oligon-kentimata+gorgon|d7 oligon-kentimata|5a oligon-kentima+antikenoma+apli|
3a yporroi+gorgon|4c petasti-elafron-apostrophos|48 petasti-synecheia-elafron|22 petasti-yporroi|2b ison-apostrophos''') | table(LOIPA, '''
3f oligon-kentima+antikenoma|70 elafron-kentimata|73 oligon-ypsili-left|30 ison|29 apostrophos|53 petasti-ypsili-left|50 synecheia-elafron-kentimata|
64 oligon-kentima-ypsili-right|66 oligon-kentima-ypsili-above|61 oligon-ypsili-right-kentimata|a0 apostrophos-yporroi|44 petasti-kentima-ypsili-right|
9e apostrophos-kentimata|46 petasti-kentima-ypsili-above|41 oligon-ypsili-left-kentimata|5b elafron-apostrophos-kentimata|3d elafron-apostrophos|
74 yporroi-kentimata|54 yporroi-kentimata+gorgon|a4 yporroi|65 yporroi+digorgon|2f oligon-kentimata+digorgon|78 chamili-apostrophos|
76 chamili-elafron-apostrophos|2b chamili|2d elafron|5f oligon-kentima-above|47 petasti-ypsili-ypsili|67 oligon-ypsili-ypsili|5a petasti-chamili''')
SIGNS = {key: value[0] for key, value in (table(NEUMES, '''75 klasma|69 klasma|49 klasma|91 klasma|55 klasma|72 gorgon|65 gorgon|d8 gorgon|d0 gorgon|45 gorgon|
52 gorgon|e4 gorgon-dot-right|2f psifiston|6d antikenoma|4d antikenoma|2a apli|38 apli|39 dipli|28 dipli|30 tripli|29 tripli|3c omalon|2c omalon|
fa eteron|3f eteron|f9 eteron|5e eteron|74 yfesi2|79 yfesi2|59 yfesi4|54 yfesi4|6e diesis4|62 diesis4|4e diesis6|42 diesis6|77 argon|57 argon|43 kentima''') | table(LOIPA, '''7d eteron|5d omalon|32 digorgon|a3 digorgon|
a5 digorgon|5e trigorgon|a8 trigorgon|36 trigorgon|a6 trigorgon|a9 trigorgon|37 trigorgon|40 gorgon|ab gorgon|24 gorgon|25 gorgon|21 gorgon-dot-right|
31 gorgon-dot-right|a2 gorgon-dot-right|7e gorgon-dot-left|aa gorgon-dot-left|60 gorgon-dot-left|a1 gorgon-dot-left|23 digorgon-dot-left|33 digorgon-dot-left|
a7 digorgon-dot-left|26 digorgon-dot-above|34 digorgon-dot-above|ae digorgon-dot-above|71 diargon|7c apli''') | table(FTHORES, '''27 stavros|22 stavros|
6e diesis2|62 diesis2|38 yfesi-geniki|75 yfesi-geniki|2a yfesi-geniki|55 yfesi-geniki|46 @diatonic:pa|66 @diatonic:pa|76 @diatonic:pa|
4a @diatonic:di|6a @diatonic:di|6d @diatonic:di|4d @diatonic:di|6b @diatonic:ke|4b @diatonic:ke|2c @diatonic:ke|44 @diatonic:ni|64 @diatonic:ni|43 @diatonic:ni|
63 @diatonic:ni|3a @diatonic:ni'|3b @diatonic:ni'|68 @diatonic:ga|48 @diatonic:ga|67 @diatonic:vou|47 @diatonic:vou|6c @diatonic:zo|4c @diatonic:zo|
32 @soft:di|77 @soft:di|40 @soft:di|23 @soft:ke|33 @soft:ke|7c @soft:ke|45 @soft:ke|24 @hard:di|52 @hard:di|34 @hard:di|72 @hard:di|
21 @hard:pa|31 @hard:pa|71 @hard:pa|51 @hard:pa|29 @enharmonic:ga|30 @enharmonic:ga|4f @enharmonic:ga|6f @enharmonic:ga|39 @zygos|49 @zygos|28 @zygos|69 @zygos|57 @soft:di|3c @diatonic:ke|3f @diatonic:ni'|2f @diatonic:ni'|56 @diatonic:pa|65 @soft:ke|58 @hard:di|5f @kliton|2d @kliton|60 @spathi|7e @spathi|3d diesis-geniki|2b diesis-geniki|5b diesis-geniki''')).items()}
# The second sign of a μαρτυρία: it tells the scale. On a note of the diatonic scale it is that of its place in the tetrachord.
KINDS = {(NEUMES, key): name for key, name in {0x21: 'pa', 0x23: 'ga', 0x25: 'chromatic', 0x26: 'di', 0x40: 'vou', 0x24: 'chromatic-di'}.items()}
DIATONIC = dict(zip(NOTES, ['di', 'pa', 'vou', 'ga', 'di', 'pa', 'vou']))
# The dots and dashes of a μαρτυρία, breaths, bars, the numbers of beats, and what else has no part in the melody.
SKIPPED = {(font, int(key, 16)) for font, keys in {
    NEUMES: '20 6f 4f 70 50 5b 60 7e a9 d4 21 23 25 26 40', LOIPA: '3c 3e 4d 20', FTHORES: 'a9 a8 20 36 5e 33 35 37 26 53 73 41 78 63 61',
}.items() for key in keys.split()} - set(SIGNS) - set(KINDS)
STATIONS = dict(zip([0x37, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36], NOTES))
VAREIA, PAUSE = 0x5C, (LOIPA, 0x5C)
BEATS = {'apli': 1, 'dipli': 2, 'tripli': 3}  # §26: the dots of a βαρεῖα without a neume
COMPOUND = {'petasti-yporroi': [-1, -1], 'petasti-synecheia-elafron': [-1, -1], 'ison-apostrophos': [0, -1], 'apostrophos-yporroi': [-1, -1, -1], 'petasti-chamili': [-4]}  # not in src/neumes.ts yet
MOVES |= COMPOUND


def ink_of(pdf):
    """For each glyph of the neume fonts the box of its ink, in parts of the font size."""
    boxes, seen = {}, set()
    for page in pdf:
        for xref, _, kind, name, *_ in page.get_fonts():
            name = name.split('+')[-1].replace(' ', '')
            if name in seen or kind != 'Type0' or not name.startswith(('BZ', 'MK')):
                continue
            seen.add(name)
            font = TTFont(io.BytesIO(pdf.extract_font(xref)[3]))
            for i, glyph in enumerate(font.getGlyphOrder()):
                shape, em = font['glyf'][glyph], font['head'].unitsPerEm
                if shape.numberOfContours:
                    boxes[name, i] = (shape.xMin / em, shape.xMax / em)
    return boxes


def typed(job):
    """The characters of some pages: (font, key, x, y, left and right end of the ink, size)."""
    path, numbers, ink = job
    pdf = pymupdf.open(path)
    pages = []
    for number in numbers:
        chars = []
        for span in pdf[number].get_texttrace():
            font, size = span['font'].split('+')[-1].replace(' ', ''), span['size']
            for code, glyph, (x, y), box in span['chars']:
                if code != 32:
                    left, right = ink.get((font, glyph), (0, (box[2] - box[0]) / size))
                    chars.append((font, code & 0xFF if font.startswith('BZ') else code, x, y, x + left * size, x + right * size, size))
        pages.append((number + 1, list({(font, key, round(x, 1), round(y, 1)): (font, key, x, y, *rest) for font, key, x, y, *rest in chars}.values())))  # some books print every sign twice
    return pages


def pages_of(path):
    """[(page number, characters)]"""
    pdf = pymupdf.open(path)
    ink, jobs = ink_of(pdf), 16
    with ProcessPoolExecutor() as pool:
        return sorted(sum(pool.map(typed, [(str(path), range(i, len(pdf), jobs), ink) for i in range(jobs)]), []))


def headings(chars):
    """[(height, keys)] of the headings that name an ἦχος: the word Ἦχος is one glyph, and its μαρτυρία follows."""
    out = []
    for font, key, x, y, *_ in sorted(chars, key=lambda c: (c[3], c[2])):
        if (font, key) == (HEADING, 0xF060):
            near = {(c[0], c[1] & 0xFF) for c in chars if c[0].startswith(('MK', 'BZ')) and c[0] != 'MK2015' and abs(c[3] - y) < 14 and x - 3 < c[2] < x + 140}
            out.append((y, near - {(HEADING, 0x60), (HEADING, 0x20)}))
    return out


def lines(chars):
    """[(height, items)] of a page. The items are those of ez.read; `under` is the text below a neume."""
    signs = sorted((c for c in chars if c[0] in (NEUMES, LOIPA, FTHORES) and c[6] > SIZE and c[:2] not in SKIPPED), key=lambda c: c[3])
    rows = []
    for char in signs:
        if rows and char[3] - rows[-1][-1][3] < 14:
            rows[-1].append(char)
        else:
            rows.append([char])
    full = [row for row in rows if any(c[:2] in BASES for c in row)]
    for row in rows if full else ():  # a φθορά can stand so high or low that it looks like a line of its own
        if row not in full:
            nearest = min(full, key=lambda other: min(abs(c[3] - row[0][3]) for c in other))
            if min(abs(c[3] - row[0][3]) for c in nearest) < 24:
                nearest += row
                row.clear()
    rows = [row for row in rows if row]
    words = [c for c in chars if c[0].startswith(WORDS)]
    out = []
    for row in rows:
        y = row[0][3]
        items = read(row)
        letters = {(round(c[2]), chr(c[1])) for c in words if y + 2 < c[3] < y + 20}  # the page prints each one twice
        neumes = [item for item in items if 'name' in item]
        for x, letter in sorted(letters):
            if neumes and letter.isalpha():
                item = min(neumes, key=lambda item: max(item['box'][0] - 2 - x - 4, x + 4 - item['box'][1] - 6, 0) + abs(x + 4 - sum(item['box']) / 2) / 100)
                item['under'] += letter
        out.append((y, items))
    return out


def read(row):
    bases, marks = [], []
    for font, key, _, _, left, right, _ in row:
        box = (left, right)
        if (font, key) in BASES:
            name, *signs = BASES[font, key]
            bases.append({'name': name, 'signs': signs, 'under': '', 'box': box})
        elif font == NEUMES and key in STATIONS:
            bases.append({'note': STATIONS[key], 'box': box})
        elif (font, key) == (NEUMES, VAREIA):
            bases.append({'vareia': True, 'signs': [], 'box': box})
        elif (font, key) == PAUSE:
            bases.append({'rest': 1, 'signs': [], 'box': box})
        elif (font, key) in KINDS:
            marks.append((KINDS[font, key], box))
        elif (font, key) in SIGNS:
            marks.append((SIGNS[font, key], box))
        else:
            bases.append({'unknown': f'{font} {key:02x}', 'box': box})
    bases.sort(key=lambda item: item['box'][0])
    once = [(sign, box) for i, (sign, box) in enumerate(marks) if not any(sign == other and abs(box[0] - at[0]) < 3 for other, at in marks[:i])]  # a few are printed twice in one place
    for sign, (left, right) in sorted(once, key=lambda mark: mark[0] not in BEATS):
        def away(item):
            a, b = item['box']
            return min(right, b) <= max(left, a), abs(left + right - a - b)
        if sign in KINDS.values():
            for item in bases:
                if 'note' in item and away(item)[1] < 28:
                    item['kind'] = sign
            continue
        near = [item for item in bases if 'name' in item or 'gorgon' in sign and ('rest' in item or item.get('signs')) or 'vareia' in item and sign in BEATS]
        if not near:
            continue
        if sign == 'kentima':  # one put at the right end of an ὀλίγον
            near = [item for item in near if item['name'] in ('oligon', 'oligon-kentimata') and item['box'][0] < left < item['box'][1] + 9]
            if near:
                near[-1]['name'] = near[-1]['name'].replace('oligon', 'oligon-kentima')
            else:
                bases.append({'unknown': sign, 'box': (left, right)})
            continue
        item = min(near, key=away)
        if sign.startswith('@'):  # over a μαρτυρία it acts where the melody stands there, on the neume before
            over = [i for i, other in enumerate(bases) if 'note' in other and other['box'][0] - 2 < (left + right) / 2 < other['box'][1] + 2]
            item = next((other for other in reversed(bases[:over[0]]) if 'name' in other), item) if over else item
        if sign == 'stavros':
            item['stavros'] = True
        else:
            item['signs'].append(sign)
        if item['signs'].count('argon') == 2:
            item['signs'] = [sign for sign in item['signs'] if sign != 'argon'] + ['diargon']
        for alike in ('gorgon', 'argon'), ('klasma',), ('apli', 'dipli', 'tripli'):
            if sum(one.split('-dot')[0].endswith(alike) for one in item['signs']) > 1:
                item['unknown'] = alike[0]  # two that divide or lengthen, as over the two halves of a compound neume
    out, vareia = [], False
    for item in bases:
        if 'vareia' in item:
            beats = sum(BEATS.get(sign, 0) for sign in item['signs'])
            if beats:
                out.append({'rest': beats, 'signs': [sign for sign in item['signs'] if sign not in BEATS], 'box': item['box']})
            vareia = not beats
            continue
        if vareia and 'name' in item:
            item['signs'].insert(0, 'vareia')
        vareia = False
        out.append(item)
        if item.pop('stavros', False):
            out.append({'name': 'stavros', 'signs': [], 'under': '', 'box': item['box']})
    return out
