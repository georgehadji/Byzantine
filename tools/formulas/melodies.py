"""Writes the old melodies of the two Greek books as scores, with their words and the ἴσον. See docs/hymns.md.

    python3 tools/formulas/melodies.py tools/formulas/words <out> <vespers.pdf> <liturgy.pdf> [part of a name]

The books print the words without accents and repeat the vowel of a held syllable. That folder holds a file for each melody with its words as they are
written, and `align` finds which syllable each neume begins. What the books do not make certain is reported, not guessed.
"""
import re
import sys
import unicodedata
from pathlib import Path
from statistics import median

from bz import HEADING, lines, pages_of
from ez import MOVES, NOTES, step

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
    if name == 'yporroi-kentimata' and signs.count('gorgon') == 2:  # one over each half
        return [{**item, 'name': 'yporroi', 'signs': [s for s in signs if s != 'gorgon'] + ['gorgon']}, {**item, 'name': 'kentimata', 'signs': ['gorgon'], 'under': ''}], None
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


def items_of(pages, start, end):
    """The items between two places (page, height), with the changes of the ἴσον among them."""
    out = []
    for number in range(start[0], end[0] + 1):
        chars = pages[number]
        for y, items in lines(chars):
            if not items or not start <= (number, y) < end:
                continue
            drones = sorted((c[4], chr(c[1] & 0xFF)) for c in chars if c[0] == HEADING and c[1] & 0xFF != 0x20 and abs(c[3] - y) < (22 if chr(c[1] & 0xFF) in NAMES and c[3] > y else 9))
            for x, letter in drones:
                at = min((item for item in items if 'name' in item), key=lambda item: abs(sum(item['box']) / 2 - x - 4))
                if letter in NAMES:  # not the ἴσον: a small letter that tells which note a φθορά makes of this one
                    at['signs'] = [re.sub('^(@soft|@hard):.*', rf'\1:{NAMES[letter]}', sign) for sign in at['signs']]
                else:
                    at['drone'] = DRONES.get(letter, f'?{letter}')
            out += [{**item, 'page': number, 'y': round(y), **({'under': NOTES_IN_IT.sub('', item['under'])} if 'under' in item else {})} for item in items]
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


def name_of(at):
    octave = at // 7
    return NOTES[at % 7] + (',' * -octave if octave < 0 else "'" * octave)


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
            if fresh:
                named = sung_from(item['note'], flat[place + 1:])
            if named == at and fresh and not shift:
                pass  # the end of one verse and the beginning of the next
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
        elif 'name' in item:
            fresh = False
            at += sum(MOVES[item['name']])
            for sign in item['signs']:
                if sign.startswith('@') and ':' in sign:
                    sign = '@enharmonic:zo' if sign == '@enharmonic:ga' and at % 7 == 6 else sign
                    shift = near(sign.split(':')[1], at) - at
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
    return out, doubts, lost


VESPERS, LITURGY = 0, 1
BOOKS = ('Μέγας Ἑσπερινός', 'Θεία Λειτουργία')
STARTS = {1: 'pa', 2: 'di', 3: 'ga', 4: 'vou', 5: 'pa', 6: 'pa', 7: 'ga', 8: 'ni'}
SLOW = {4: 'di', 7: 'zo,'}  # where the papadic melodies of an ἦχος begin, if elsewhere


def group(kind, title, english, composer, book, style, tempo, places, starts):
    """The same hymn in the eight ἦχοι."""
    return {f'mode{mode}-{kind}': dict(title=title, english=english, composer=composer, book=book, mode=mode, style=style, tempo=tempo, start=starts.get(mode, STARTS[mode]),
                                      begin=begin, end=end) for mode, (begin, end) in enumerate(places, 1)}


def single(mode, title, english, composer, book, style, tempo, begin, end):
    return dict(title=title, english=english, composer=composer, book=book, mode=mode, style=style, tempo=tempo, start=STARTS[mode], begin=begin, end=end)


# Only melodies with the name of an old composer above them. Each lies between two places of a book: (page, height).
PIECES = {
    **group('stichologia', 'Στιχολογία Ἑσπερινοῦ, Ἰωάννου Πρωτοψάλτου', 'Psalm verses of Vespers, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης, Ἀναστασιματάριον 1905',
            VESPERS, 'heirmologic', 168, [
                ((46, 625), (51, 596)), ((63, 560), (68, 667)), ((80, 120), (85, 163)), ((94, 622), (100, 100)),
                ((110, 558), (116, 100)), ((128, 556), (133, 540)), ((147, 430), (153, 100)), ((163, 619), (168, 667))], {5: 'ke'}),
    **group('makarismoi', 'Μακαρισμοί, Πέτρου Ἐφεσίου', 'Beatitudes, by Petros of Ephesus', 'Πέτρος Ἐφέσιος', LITURGY, 'heirmologic', 168, [
        ((17, 460), (22, 0)), ((22, 260), (25, 0)), ((25, 272), (30, 0)), ((30, 326), (37, 0)),
        ((37, 326), (41, 0)), ((41, 323), (45, 0)), ((45, 280), (50, 0)), ((50, 313), (54, 0))], {2: 'pa', 5: 'ke', 6: 'di'}),
    **group('cherouvikon', 'Χερουβικόν, Θεοδώρου Φωκαέως', 'Cherubic hymn, by Theodoros Phokaeus', 'Θεόδωρος Φωκαεύς', LITURGY, 'papadic', 92, [
        ((171, 455), (174, 690)), ((174, 704), (178, 108)), ((178, 118), (181, 412)), ((181, 426), (185, 0)),
        ((185, 131), (188, 670)), ((188, 683), (192, 0)), ((192, 115), (195, 353)), ((195, 367), (199, 390))], SLOW),
    'mode8-anoixantaria': single(8, 'Ἀνοιξαντάρια, Θεοδώρου Φωκαέως', 'Anoixantaria, by Theodoros Phokaeus', 'Θεόδωρος Φωκαεύς, ἀπὸ τὴ Μουσικὴ Συλλογὴ τοῦ Γ. Πρωγάκη',
                                 VESPERS, 'papadic', 120, (7, 250), (18, 150)),
    'mode8-makarios-anir': single(8, 'Μακάριος ἀνήρ, Πέτρου Λαμπαδαρίου', 'Blessed is the man, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος, σύντμηση Μανουὴλ Πρωτοψάλτου',
                                  VESPERS, 'papadic', 120, (32, 300), (45, 0)),
    'mode2-axion-chourmouziou': single(2, 'Ἄξιόν ἐστιν, Χουρμουζίου Χαρτοφύλακος', 'It is truly meet, by Chourmouzios', 'Χουρμούζιος Χαρτοφύλαξ', LITURGY, 'papadic', 92, (227, 575), (229, 0)),
    'mode2-axion-archaion': single(2, 'Ἄξιόν ἐστιν, ἀρχαῖον μέλος', 'It is truly meet, old melody', 'ἀρχαῖον μέλος', LITURGY, 'papadic', 92, (229, 194), (231, 0)),
    'mode2-dynamis': single(2, 'Δύναμις, ἀρχαῖον μέλος', 'Dynamis, old melody', 'ἀρχαῖον μέλος', LITURGY, 'papadic', 92, (136, 95), (137, 0)),
    'mode1-soma-christou': single(1, 'Σῶμα Χριστοῦ, Πέτρου Λαμπαδαρίου', 'Communion hymn of Easter, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', LITURGY, 'papadic', 92, (467, 138), (469, 260)),
}
# The other quick melodies of Β΄ and πλ. Β΄ exchange their scales, as the Committee says of the heirmologic ones (§67).
STICHERARIC = {'mode2-stichologia', 'mode6-stichologia'}


def head(name, piece, sure):
    first, last = piece['begin'][0], piece['end'][0] - (piece['end'][1] <= 100)
    lines = [
        '# Written by tools/formulas/melodies.py from the collection of Δ. Παπαδόπουλος; see docs/hymns.md.',
        f"title: {piece['title']}", f"title-en: {piece['english']}", f"mode: {piece['mode']}",
        f"style: {'sticheraric' if name in STICHERARIC else piece['style']}", f"tempo: {piece['tempo']}", f"start: {piece['start']}",
        f"source: {piece['composer']}. Από τη συλλογή του Δ. Παπαδόπουλου «{BOOKS[piece['book']]}», Κιλκίς 2020, σ. {first}{f'-{last}' if last > first else ''}",
    ]
    for el, en in sure:
        lines += [f'doubt: {el}', f'doubt-en: {en}']
    return [*lines, '---']


DRONE = ('Οι αλλαγές του ισοκρατήματος είναι του συλλέκτη, όχι του συνθέτη.', 'The changes of the ison are those of the collector, not of the composer.')
LOST = ('Σε λίγα σημεία η πεταστή που στηρίζει κατιόντες χαρακτήρες παραλείφθηκε. Οι φθόγγοι μένουν οι ίδιοι.', 'In a few places the petasti that carries descending signs was left out. The notes stay the same.')
SHARP = ('Σε δύο σημεία το βιβλίο έχει μια γενική δίεση, που η εφαρμογή δεν ξέρει ακόμη. Παραλείφθηκε.', 'In two places the book has a general sharp, which the app does not know yet. It was left out.')


def main():
    texts, out, *paths = map(Path, sys.argv[1:5])
    wanted = sys.argv[5] if len(sys.argv) > 5 else ''
    books = [dict(pages_of(path)) for path in paths]
    for name, piece in PIECES.items():
        if wanted not in name:
            continue
        text = ' '.join(re.sub('#.*', '', (texts / f'{name}.txt').read_text()).split())
        body, doubts, lost = write(items_of(books[piece['book']], piece['begin'], piece['end']), text, piece['start'])
        sure = [why for why, there in ((DRONE, any('[ison:' in line for line in body)), (LOST, any(gone.startswith('petasti') for gone in lost)), (SHARP, any('general' in doubt for doubt in doubts))) if there]
        (out / f'{name}.txt').write_text('\n'.join([*head(name, piece, sure), *body]) + '\n')
        for doubt in doubts:
            print(f'{name}: {doubt}')


if __name__ == '__main__':
    main()
