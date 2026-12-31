"""Writes the old melodies of the Greek books in pieces.py as scores, with their words and the ἴσον. See docs/hymns.md.

    python3 tools/formulas/melodies.py <folder of the books, named as in pieces.py> <out> [part of a name]

The books print the words without accents and repeat the vowel of a held syllable. The folder words/ holds a file for each melody with its words as they are
written, and `align` finds which syllable each neume begins. What the books do not make certain is reported, not guessed.
"""
import json
import re
import subprocess
import sys
import unicodedata
from itertools import accumulate
from pathlib import Path
from statistics import median

from bz import DIATONIC, HEADING, HEADINGS, lines, pages_of
from ez import MOVES, NOTES, step
from pieces import BOOKS, PIECES

VOWELS = set('αεηιουω')
ONSETS = set('''βγ βδ βλ βρ γδ γκ γλ γν γρ δν δρ ζβ θλ θν θρ κλ κμ κν κρ κτ μν μπ ντ πλ πν πρ πτ σβ σγ σθ σκ σλ σμ σπ στ σφ σχ τζ τλ τμ τρ τσ φθ φλ φν φρ χθ χλ χμ χν χρ
σθλ σθρ σκλ σκν σκρ σπλ σπρ στλ στρ σφρ φθρ χθρ μπρ ντρ'''.split())


def bare(text):
    """Small letters without accents."""
    return ''.join(c for c in unicodedata.normalize('NFD', text.lower()) if c.isalpha()).replace('ς', 'σ')


def syllables(word):
    """The syllables of a written word, by the rules of the grammar."""
    marks = [unicodedata.normalize('NFD', c) for c in word]
    base = [m[0].lower() for m in marks]
    nuclei, i = [], 0
    while i < len(word):
        if base[i] not in VOWELS:
            i += 1
            continue
        two = i + 1 < len(word) and (base[i] + base[i + 1] in ('αι', 'ει', 'οι', 'υι', 'αυ', 'ευ', 'ηυ', 'ου')) and '\u0308' not in marks[i + 1] and not set(marks[i][1:]) - {'\u0308'}
        nuclei.append((i, i + 1 + two))
        i += 1 + two
    if len(nuclei) < 2:
        return [word]
    cuts = [0]
    for (_, end), (start, _) in zip(nuclei, nuclei[1:]):
        between = ''.join(base[end:start])
        cuts.append(start - len(between) if len(between) < 2 or between in ONSETS else end + 1)
    return [word[a:b] for a, b in zip(cuts, cuts[1:] + [len(word)])]


def spelled(text):
    """[(syllable as it is shown, its letters)]"""
    out = []
    for word in text.split():
        cut = word.endswith('-')  # broken off, to be sung again, as slow melodies do
        parts = syllables(word.rstrip('-'))
        out += [(part + ('-' if cut or i < len(parts) - 1 else ''), bare(part)) for i, part in enumerate(parts)]
    return out


def split(letters):
    """The consonants before, the vowels, the consonants after."""
    return re.fullmatch('([^αεηιουω]*)([αεηιουω]*)(.*)', letters).groups()


def sound(vowels):
    """The same for vowels that sound alike, which the books sometimes confuse."""
    return {'ω': 'ο', 'η': 'ι', 'υ': 'ι', 'ει': 'ι', 'οι': 'ι', 'υι': 'ι', 'αι': 'ε'}.get(vowels, vowels)


def begins(printed, syllable):
    """How badly the printed letters fit a syllable that begins here."""
    if not printed:
        return 1.2  # an initial set in another font
    (a, vowels, b), (c, wanted, d) = split(printed), split(syllable)
    if vowels != wanted and sound(vowels) == sound(wanted) and a == c:
        return .6
    if vowels != wanted:
        return (.4 if vowels and a[-1:] == c[-1:] else 1) if wanted.startswith(vowels) else 1.5 if vowels.endswith(wanted) or wanted.endswith(vowels) else 3
    return min(1, .3 * (a[-1:] != c[-1:]) + .1 * (b != d) + .1 * (a != c))


def goes_on(printed, syllable):
    """How badly they fit a syllable that is held."""
    if not printed:
        return .3
    a, vowels, b = split(printed)
    wanted = split(syllable)[1]
    if vowels and not a and len(wanted) == 2 and len(vowels) == 1 and wanted.startswith(vowels):
        return .3  # a diphthong that is opened: ε ε ευ
    return 3 if not vowels or a or not wanted.endswith(vowels[-1]) else .2 if b and b != split(syllable)[2] else 0


def align(neumes, words):
    """For each neume the syllable it begins, or None. Also what fits badly."""
    far, width = float('inf'), 120
    slope = len(words) / max(1, len(neumes))
    rows = [{-1: (0, None)}]
    for i, (printed, may_begin) in enumerate(neumes):
        row, middle = {}, i * slope
        for j, (cost, _) in rows[-1].items():
            if abs(j - middle) > width:
                continue
            options = [(j, goes_on(printed, words[j][1]) if j >= 0 else 9, False)]
            if may_begin:
                options += [(j + k, begins(printed, words[j + k][1]) + 4 * (k - 1), True) for k in (1, 2, 3) if j + k < len(words)]
            for to, more, new in options:
                if cost + more < row.get(to, (far,))[0]:
                    row[to] = (cost + more, (j, new, more))
        rows.append(row)
    at = max(rows[-1], key=lambda j: (-rows[-1][j][0] - 4 * (len(words) - 1 - j)))
    out, bad = [None] * len(neumes), []
    if at < len(words) - 1:
        bad.append(f'the last {len(words) - 1 - at} syllables are not sung')
    for i in range(len(neumes), 0, -1):
        before, new, cost = rows[i][at][1]
        if new:
            out[i - 1] = at
            bad += [f'"{words[k][0]}" is not sung' for k in range(before + 1, at)]
        if cost >= 1.5:
            bad.append(f'neume {i} "{neumes[i - 1][0]}" for "{words[at][0]}" in "{" ".join(n for n, _ in neumes[max(0, i - 5):i + 4])}"')
        at = before
    return out, bad[::-1]


def respelled(item):
    """The neumes of src/neumes.ts for a compound one that it does not have."""
    name, signs, under = item['name'], item['signs'], item['under']
    first = [s for s in signs if s in ('vareia', 'psifiston')]
    rest = [s for s in signs if s not in first]
    over = [s for s in signs if s.startswith('gorgon')]
    if name == 'yporroi-kentimata' and len(over) == 2:  # one over each half
        return [{**item, 'name': 'yporroi', 'signs': [s for s in signs if s not in over] + over[:1]}, {**item, 'name': 'kentimata', 'signs': over[1:], 'under': ''}], None
    if name == 'yporroi-kentimata' and signs:
        return [{**item, 'name': 'yporroi', 'signs': [s for s in signs if 'gorgon' not in s]}, {**item, 'name': 'kentimata', 'signs': [s for s in signs if 'gorgon' in s], 'under': ''}], 'split'
    parts = {
        'apostrophos-yporroi': ('apostrophos', 'yporroi'), 'ison-apostrophos': ('ison', 'apostrophos'),
        'petasti-synecheia-elafron': ('synecheia-elafron',), 'petasti-yporroi': ('yporroi',), 'petasti-chamili': ('chamili',),
    }.get(name)
    if not parts:
        return [item], None
    if len(parts) == 1:
        return [{**item, 'name': parts[0]}], name
    return [{**item, 'name': parts[0], 'signs': first}, {**item, 'name': parts[1], 'signs': rest, 'under': ''}], None


DRONES = {**dict.fromkeys('jJ', 'di'), **dict.fromkeys('fF', 'pa'), **dict.fromkeys('dD', 'ni'), **dict.fromkeys('kK', 'ke'), **dict.fromkeys('hH', 'ga'),
          **dict.fromkeys('gG', 'vou'), **dict.fromkeys('sS', 'zo,'), **dict.fromkeys('aA', 'melody'), **dict.fromkeys(':;', 'di,'), **dict.fromkeys("'\"", 'ke,')}


NOTES_IN_IT = re.compile('Εἰςστίχους.*?τέλος')  # which verse of the psalm this is, set among the words


NAMES = {'v': 'pa', 'm': 'di', 'M': 'di', '/': 'di', 'b': 'vou'}


def bare_of_headings(chars):
    """The characters without the rows of the headings, whose neumes and φθορές only tell where the melody starts."""
    heads = [(x, y) for font, key, x, y, *_ in chars if font in HEADINGS and key & 0xFF == 0x60]
    return [c for c in chars if not any(abs(c[3] - y) < 16 and x - 60 < c[2] < x + 150 for x, y in heads)]


def items_of(pages, piece, drones):
    """The items of a melody, with the changes of the ἴσον among them if they are to be taken from the book."""
    out, start, end, corrected = [], piece['begin'], piece['end'], dict(piece['corrected'])
    for number in range(start[0], end[0] + 1):
        chars = pages[number]
        for y, items in lines(chars if drones else bare_of_headings(chars)):
            if not items or not start <= (number, y) < end or any(a <= (number, y) < b for a, b in piece['left_out']):
                continue
            letters = sorted((c[4], chr(c[1] & 0xFF)) for c in chars if c[0] == HEADING and c[1] & 0xFF != 0x20 and abs(c[3] - y) < (22 if chr(c[1] & 0xFF) in NAMES and c[3] > y else 9))
            for x, letter in letters if drones else ():
                at = min((item for item in items if 'name' in item), key=lambda item: abs(sum(item['box']) / 2 - x - 4))
                if letter in NAMES:  # not the ἴσον: a small letter that tells which note a φθορά makes of this one
                    at['signs'] = [re.sub('^(@soft|@hard):.*', rf'\1:{NAMES[letter]}', sign) for sign in at['signs']]
                else:
                    at['drone'] = DRONES.get(letter, f'?{letter}')
            change = corrected.pop((number, round(y)), {})
            if 'station' in change:  # a misprinted μαρτυρία
                next(item for item in items if 'note' in item).update(note=change['station'])
            first = next((item for item in items if 'name' in item), None)
            for place, sign in change.get('signs', {}).items():  # one that the book leaves out, though its next μαρτυρίες show it
                [item for item in items if 'name' in item][place]['signs'].append(sign)
            if 'ison' in change:
                first['drone'] = change['ison']
            if 'verse' in change:  # the heading of a verse tells where it starts
                out.append({'note': change['verse'], 'verse': True})
            out += [{**item, 'page': number, 'y': round(y), **({'under': NOTES_IN_IT.sub('', item['under'])} if 'under' in item else {})} for item in items]
    if corrected:
        raise ValueError(f'nothing stands at {list(corrected)}')
    return out


def near(note, at):
    """The octave of a note that is nearest to a step."""
    named = step(note)
    return named + 7 * round((at - named) / 7)


def sung_from(note, items):
    """The octave of the note where a verse begins, by where its first phrase then lies."""
    at, heights = step(note), []
    for item in items:
        if 'note' in item and heights:
            break
        for move in MOVES[item['name']] if 'name' in item else []:
            at += move
            heights.append(at)
    return min((step(note) + 7 * octave for octave in (-1, 0, 1)), key=lambda first: abs(median(heights or [step(note)]) - step(note) + first - 4))


def shift_of(note, steps, shift):
    """What a φθορά adds to the names of the notes. Which note of its neume it stands on, src/engine.ts tells the same way."""
    for by in 0, shift:
        if any((step(note) - at - by) % 7 == 0 for at in steps):
            return by
    at = next((at for at in reversed(steps) if (step(note) - at) % 7 in (3, 4)), steps[-1])  # a fourth or a fifth away
    return near(note, at) - at


def name_of(at):
    octave = at // 7
    return NOTES[at % 7] + (',' * -octave if octave < 0 else "'" * octave)


def takes_from_before(item):
    """Whether a neume begins in the last half beat of the one before."""
    name = item.get('name')
    return name == 'synecheia-elafron' or bool(name) and len(MOVES[name]) == 1 and any('gorgon' in sign for sign in item['signs'])


def write(items, text, start):
    """The lines of a score, what is doubtful in it, and the compound neumes that lost a sign."""
    doubts, lost, flat = [], set(), []
    for item in items:
        if 'unknown' in item and not (item.get('name') == 'yporroi-kentimata' and item['unknown'] == 'gorgon'):
            doubts.append(f"p. {item['page']} y {item['y']}: unknown {item['unknown']}")
        if 'name' in item and item['name'] != 'stavros':
            parts, gone = respelled(item)
            flat += parts
            lost |= {gone} - {None}
        else:
            flat.append(item)
    sung = [item for item in flat if 'name' in item and item['name'] != 'stavros']
    words = spelled(text)
    begun, bad = align([(bare(item['under']), item['name'] != 'kentimata') for item in sung], words)
    doubts += bad
    under = {id(item): '_' if j is None else words[j][0] for item, j in zip(sung, begun)}
    at, shift, out, tokens, line, fresh = step(start), 0, [], [], [], True
    printed = []  # the second sign of each μαρτυρία that is written

    def end():
        nonlocal tokens, line
        if tokens:
            out.append(' '.join(tokens))
            out.append('> ' + ' '.join(line)) if line else None
        tokens, line = [], []
    for place, item in enumerate(flat):
        if 'drone' in item:
            drone = item['drone'] if item['drone'] == 'melody' else name_of(step(item['drone']) + shift)
            tokens.append(f'[ison:{drone}]')
        if 'rest' in item:
            tokens.append('+'.join([f"rest{item['rest']}", *item['signs']]))
        elif 'note' in item:
            named = near(item['note'], at)
            if 'verse' in item:
                end()
                tokens.append(f"[verse:{item['note']}]")
                printed.append(None)
                at, shift, fresh = step(item['note']), 0, False
                continue
            printed.append(item.get('kind') if tokens else None)
            if fresh:
                named = sung_from(item['note'], flat[place + 1:])
            if named == at and fresh and not shift:
                printed.pop()  # the end of one verse and the beginning of the next
            elif named == at and not fresh or not fresh and near(item['note'], at + shift) == at + shift:
                tokens.append(f"[{name_of(named if named == at else at + shift)}]")
            else:  # after the end of a verse the next one may start elsewhere
                if not fresh:
                    doubts.append(f"p. {item['page']} y {item['y']}: [{item['note']}] but the neumes lead to {name_of(at)}{f' ({shift:+})' if shift else ''}")
                at = named
                shift = 0
                tokens.append(f'[verse:{name_of(at)}]')
            fresh = True
            end()
        elif item.get('name') == 'stavros' and takes_from_before(flat[place + 1] if place + 1 < len(flat) else {}):
            doubts.append(f"p. {item['page']} y {item['y']}: a σταυρός was left out, because the next neume takes the same half beat")
        elif 'name' in item:
            fresh = False
            steps = list(accumulate(MOVES[item['name']], initial=at))[1:] or [at]
            at = steps[-1]
            for sign in item['signs']:
                if sign.startswith('@') and ':' in sign:
                    sign = '@enharmonic:zo' if sign == '@enharmonic:ga' and at % 7 == 6 else sign
                    shift = shift_of(sign.split(':')[1], steps, shift)
            tokens.append('+'.join([item['name'], *(('@enharmonic:zo' if s == '@enharmonic:ga' and at % 7 == 6 else s) for s in item['signs'] if s != 'diesis-geniki')]))
            if 'diesis-geniki' in item['signs']:
                doubts.append(f"p. {item['page']} y {item['y']}: a general δίεσις was left out")
            if item['name'] != 'stavros':
                line.append(under[id(item)])
                if len(line) >= 14:
                    end()
    end()
    if len(out) > 1:
        out[-2] = re.sub(r'(?: rest\d\S*)+(?=( \[[^]]*\])*$)', '', out[-2])  # the hymn is over
    return out, doubts, lost, printed


def head(name, piece, sure):
    first, last, book = piece['begin'][0], piece['end'][0] - (piece['end'][1] <= 125), BOOKS[piece['book']]
    pages = f"{first}{f'-{last}' if last > first else ''}"
    genre = next(genre for genre, names in GENRES.items() if name.split('-')[1] in names.split())
    lines = [
        '# Written by tools/formulas/melodies.py; see docs/hymns.md.',
        f"title: {piece['title']}", f"title-en: {piece['english']}", f"mode: {piece['mode']}", f"style: {piece['style']}", f"genre: {genre}",
        *[f"branch: {piece['branch']}"] * bool(piece['branch']), f"tempo: {piece['tempo']}", f"start: {piece['start']}",
        f"source: {piece['composer']}. {book['source']}, σ. {pages}",
    ]
    for el, en in sure:
        lines += [f'doubt: {el}', f'doubt-en: {en}']
    return [*lines, '---']


GENRES = {  # the kinds of src/neumes.ts, by the first word of a melody's name
    'psalms': 'kekragarion stichologia katefthynthito anoixantaria makarios', 'stichera': 'dogmatikon doxastikon eothinon', 'troparia': 'theotokion kathismata',
    'katavasies': 'katavasia', 'doxologies': 'doxologia', 'liturgy': 'makarismoi dynamis cherouvikon axion koinonikon soma',
}
DRONE = ('Οι αλλαγές του ισοκρατήματος είναι του συλλέκτη, όχι του συνθέτη.', 'The changes of the ison are those of the collector, not of the composer.')
LOST = ('Σε λίγα σημεία η πεταστή που στηρίζει κατιόντες χαρακτήρες παραλείφθηκε. Οι φθόγγοι μένουν οι ίδιοι.', 'In a few places the petasti that carries descending signs was left out. The notes stay the same.')
SHARP = ('Σε δύο σημεία το βιβλίο έχει μια γενική δίεση, που η εφαρμογή δεν ξέρει ακόμη. Παραλείφθηκε.', 'In two places the book has a general sharp, which the app does not know yet. It was left out.')


def played(path):
    """What the engine makes of a score: see stations.ts."""
    answer = subprocess.run(['node', '--no-warnings', Path(__file__).with_name('stations.ts'), path], capture_output=True, text=True)
    return json.loads(answer.stdout) if answer.returncode == 0 else {'wrong': next((line for line in answer.stderr.splitlines() if 'Error' in line), answer.stderr)}


def differs(kind, station):
    """Whether the second sign of a printed μαρτυρία tells of another scale than the one the engine has there."""
    if kind is None:
        return False
    family, note = station['family'], station['called'].rstrip(",'")
    if family in ('soft', 'hard'):
        return kind != ('chromatic-di' if family == 'hard' and (note in ('di', 'ni') or station['note'] == station['called'] == "pa'") else 'chromatic')
    own = {DIATONIC[note], DIATONIC[station['note'].rstrip(",'")]}
    return kind not in own | ({'ga'} if station['note'] == "ni'" or family == 'enharmonic' and note == 'zo' else set())  # by the τροχός; and Ζω stands over Κε as Γα over Βου


def main():
    shelf, out = map(Path, sys.argv[1:3])
    wanted = sys.argv[3] if len(sys.argv) > 3 else ''
    pages = {}
    for name, piece in PIECES.items():
        if wanted not in name:
            continue
        book = piece['book']
        if book not in pages:
            pages[book] = dict(pages_of(shelf / f'{book}.pdf'))
        text = ' '.join(re.sub('#.*', '', (Path(__file__).parent / 'words' / f'{name}.txt').read_text()).split())
        body, doubts, lost, printed = write(items_of(pages[book], piece, BOOKS[book]['drones']), text, piece['start'])
        sure = [why for why, there in ((DRONE, any('[ison:' in line for line in body)), (LOST, any(gone.startswith('petasti') for gone in lost)), (SHARP, any('general' in doubt for doubt in doubts))) if there and (why != DRONE or BOOKS[book]['drones'])]
        sure += piece['doubts']
        path = out / f'{name}.txt'
        path.write_text('\n'.join([*head(name, piece, sure), *body]) + '\n')
        found = played(path)
        if not found.get('wrong') and not found['rests'] and not BOOKS[book]['drones']:  # the ἴσον goes with the melody to its last note
            at = max(i for i, line in enumerate(body) if re.search('^[a-z]| [a-z]', line) and not line.startswith('>'))
            tokens = body[at].split()
            last = max(i for i, token in enumerate(tokens) if token[0] != '[' and not token.startswith('rest'))
            body[at] = ' '.join([*tokens[:last], f"[ison:{found['last']}]", *tokens[last:]])
            path.write_text('\n'.join([*head(name, piece, sure), *body]) + '\n')
            found = played(path)
        if found.get('wrong') or not found['rests']:
            doubts.append(found.get('wrong') or 'does not end on its ἴσον')
        else:
            stations = found['stations']
            if len(stations) != len(printed):
                doubts.append(f'{len(printed)} μαρτυρίες are printed and {len(stations)} are played')
            doubts += [f"μαρτυρία {i}: printed {kind}, played {station}" for i, (kind, station) in enumerate(zip(printed, stations), 1) if differs(kind, station)]
        for doubt in doubts:
            print(f'{name}: {doubt}')


if __name__ == '__main__':
    main()
