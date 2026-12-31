"""The melodies of two Greek books, sorted by ἦχος and kind, and the phrases that come back in them. See docs/formulas.md."""
from collections import defaultdict
from heapq import heapify, heappop, heappush
from statistics import median

from bz import COMPOUND, DIATONIC, headings, lines, pages_of
from ez import MOVES, NOTES, follows, melody, step

# What stands from which page: the kind of melody, and from where on a new piece is counted without a new heading. None: not used, because
# the kind is unclear or the melodies are recent settings.
SECTIONS = {
    'vespers': {
        1: None,
        45: 'sticheraric', 46: 'syntomon', 51: 'sticheraric', 54: 'sticheraric', 59: 'sticheraric',
        62: 'sticheraric', 63: 'syntomon', 68: 'sticheraric', 71: 'sticheraric', 76: 'sticheraric',
        78: 'sticheraric', 80: 'syntomon', 85: 'sticheraric', 87: 'sticheraric', 90: 'sticheraric',
        93: 'sticheraric', 94: 'syntomon', 100: 'sticheraric', 102: 'sticheraric', 106: 'sticheraric',
        109: 'sticheraric', 110: 'syntomon', 116: 'sticheraric', 119: 'sticheraric', 124: 'sticheraric',
        127: 'sticheraric', 128: 'syntomon', 133: 'sticheraric', 137: 'sticheraric', 141: 'sticheraric', 143: 'sticheraric',
        146: 'sticheraric', 147: 'syntomon', 153: 'sticheraric', 155: 'sticheraric', 159: 'sticheraric',
        162: 'sticheraric', 163: 'syntomon', 168: 'sticheraric', 170: 'sticheraric', 174: 'sticheraric', 176: 'sticheraric',
        179: None, 215: 'sticheraric', 256: 'heirmologic', 274: None,
    },
    'liturgy': {
        1: None, 6: 'syntomon', 22: None, 25: 'syntomon', 41: None, 45: 'syntomon', 61: 'heirmologic', 97: None, 147: 'papadic', 199: None,
        387: 'slow-heirmologic', 414: None, 418: 'papadic', 482: None, 513: 'syntomon', 534: None,
    },
}


def mode_of(keys):
    """The ἦχος that the μαρτυρία of a heading gives."""
    sign = {key for font, key in keys if font.startswith('MKIson')}
    if 0x7E in sign:  # πλάγιος
        return next((mode for key, mode in ((0x36, 8), (0x37, 5), (0x38, 6)) if key in sign), None)
    for key, mode in ((0x28, 7), (0x2A, 2), (0x37, 1), (0x39, 3), (0x33, 3), (0x29, 3), (0x36, 4), (0x5D, 4), (0x5E, 4)):
        if key in sign:
            return mode
    return None


# The scale of an ἦχος, where it is not the diatonic one. With a φθορά of another one the melody leaves the ἦχος.
SCALES = {2: 'soft', 3: 'enharmonic', 6: 'hard', 7: 'enharmonic'}


def stays(sign, at, mode, kind):
    """Whether a φθορά on this step belongs to the ἦχος itself."""
    scale, _, note = sign[1:].partition(':')
    own = 'diatonic' if (mode, kind) in ((3, 'papadic'), (7, 'papadic')) else SCALES.get(mode, 'diatonic')
    if not note or own in ('soft', 'hard') and scale != own:
        return False
    moved = (at - step(note)) % 7
    if own in ('soft', 'hard'):
        return moved % 2 == 0
    if scale == 'enharmonic':
        return moved in (0, 3)  # on Γα and on Ζω it only lowers the Ζω
    return scale == 'diatonic' and moved in (0, {(5, 'syntomon'): 4, (5, 'heirmologic'): 4, (3, 'papadic'): 3}.get((mode, kind)))  # Πα on Κε, Νη on Γα


def phrases(paths):
    """The pieces: [(name, kind, mode, phrases)], a phrase with a μαρτυρία at both ends, or None where the melody starts anew or the neumes do not lead to it."""
    pieces = {}
    for (book, sections), path in zip(SECTIONS.items(), paths):
        mode = kind = name = last = None
        between = []
        for page, chars in pages_of(path):
            if page in sections:
                kind, name = sections[page], f'{book} {page}'
            heads = [(y - 6, mode_of(keys)) for y, keys in headings(chars)]
            rows = [(y, items) for y, items in lines(chars) if all(abs(y - 6 - head) >= 14 for head, _ in heads)]
            for _, found in sorted(heads + rows, key=lambda row: row[0]):
                if not isinstance(found, list):
                    name = f'{book} {page} {found}'
                    mode, last, between = found or mode, None, []
                    continue
                for item in found:
                    if 'note' not in item:
                        between.append(item)
                        continue
                    if kind and last:
                        line = [last, *between, item]
                        good = follows(line) and any('name' in x for x in between)
                        pieces.setdefault((name, kind, mode), []).append(line if good else None)
                    last, between = item, []
    return [(*piece, found) for piece, found in pieces.items()]


VOWELS, CLOSING = set('αειουηω'), 'βγδζθκλμνξπρσςτφχψ'


def held(neumes):
    """For each neume whether it goes on with the syllable before. The books print its vowel again, the last time with the consonant that closes it."""
    out, before = [], ''
    for item in neumes:
        text = item['under'].lower()
        vowels = text.rstrip(CLOSING)
        out.append(not text or bool(before) and bool(vowels) and set(vowels) <= VOWELS and before.endswith(vowels[-1]) and len(vowels) <= 2)
        before = vowels or before
    return out


def sung(mode, kind, found):
    """The phrases of a piece as [(neume, notes, held)] with the true height of the notes, in runs that stay in the ἦχος."""
    runs, run, end, away = [], [], None, False
    lifted = 3 if (mode, kind) == (3, 'papadic') else 0
    for line in found:
        if line is None:
            runs, run, end = runs + [run], [], None
            continue
        first = step(line[0]['note'])
        sign = line[0].get('kind')
        if mode in (2, 6):
            away = away and not (sign in ('chromatic', 'chromatic-di') and line[0]['note'] in (('di', 'vou') if mode == 2 else ('pa', 'ke')))
        elif sign:
            away = sign != DIATONIC[NOTES[(first - lifted) % 7]]
        middle = median([note for note, *_ in melody(line) if note != 'rest'])
        lift = None if end is None else 7 * round((end - first) / 7)
        if lift is None or not 0 <= middle + lift <= 8.5:  # nobody sings a phrase around such a note
            runs, run, lift = runs + [run], [], 7 * round((4 - middle) / 7)
        notes = [(note if note == 'rest' else note + lift, beats, division.split('-dot')[0]) for note, beats, division in melody(line)]
        neumes, at, i = [item for item in line if 'name' in item or 'rest' in item], first + lift, 0
        over = iter(held([item for item in neumes if 'name' in item]))
        for k, item in enumerate(neumes):
            count = 1 if 'rest' in item or item['name'] == 'stavros' else len(MOVES[item['name']])
            own, i = notes[i:i + count], i + count
            start, at = at, next((note for note, *_ in reversed(own) if note != 'rest'), at)
            for sign in item.get('signs', []):
                if sign.startswith('@'):
                    away = not stays(sign, at, mode, kind)
            if away:
                runs, run = runs + [run], []
            else:
                run.append((item, own, 'name' in item and next(over), start, k == len(neumes) - 1))
                continue
            if 'name' in item:
                next(over)
        end = at
    return [run for run in runs + [run] if run]


REPEATS, LONG, LONGEST = 3, 8, 24  # how often a phrase must come back; for one of eight notes twice is enough


def plain(item, before):
    """Whether our notation has this neume and it does not lead out of the ἦχος. `before` are the notes sung before it."""
    if item.get('name') == 'stavros' and before and before[-1][2]:
        return False  # a breath needs a whole beat before it
    return item.get('name') not in COMPOUND and not any(sign.startswith('@') for sign in item.get('signs', []))


def frequent(pieces, most, shortest):
    """The phrases that come back most: [(tune, pieces it stands in, [(note before it, items)])], chosen one by one by how much of the melodies they cover."""
    seen, runs = defaultdict(list), []
    for name, kind, mode, found in pieces:
        for run in sung(mode, kind, found):
            notes, places = [], []
            for item, own_notes, *_ in run:
                places.append(len(notes))
                notes += own_notes
            off = [0] * (len(notes) + 4)  # which notes do not fall on a beat
            for i, (_, _, division) in enumerate(notes):
                for j in range({'': 0, 'gorgon': 1, 'digorgon': 2, 'trigorgon': 3}.get(division, 1)):
                    off[i + j] = 1
            rests = [False] * len(run)
            for b in range(len(run)):
                stop = places[b] + len(run[b][1])
                rests[b] = notes[stop - 1][0] != 'rest' and (notes[stop - 1][1] >= 2 or run[b][4])
                if not rests[b] or off[stop]:
                    continue
                for a in range(b, -1, -1):
                    tune = notes[places[a]:stop]
                    if len(tune) > LONGEST or not plain(run[a][0], notes[:places[a]]):
                        break
                    if off[places[a]] or kind != 'papadic' and run[a][2] and not (a and rests[a - 1]) or tune[0][0] == 'rest' or len([1 for note in tune if note[0] != 'rest']) < shortest:
                        continue
                    whole = (*tune[:-1], (tune[-1][0], 2, tune[-1][2]))  # how long the last note is held depends on what follows
                    seen[whole].append((len(runs), places[a], stop, name, run[a][3], [(item, goes_on) for item, _, goes_on, *_ in run[a:b + 1]]))
            runs.append(set())

    def free(tune):
        """The places of a phrase that no chosen one covers."""
        out, last = [], (-1, 0)
        for place in seen.get(tune, []):
            if runs[place[0]].isdisjoint(range(place[1], place[2])) and (place[0] != last[0] or place[1] >= last[1]):
                out.append(place)
                last = place[0], place[2]
        return out

    out = []
    # What a phrase covers only shrinks as others are chosen, so the one that is still first after a new count is the best.
    heap = [(-len(places) * (len(tune) - 2), i, tune) for i, (tune, places) in enumerate(seen.items()) if len(places) > 1]
    heapify(heap)
    while heap and len(out) < most:
        worth, i, tune = heappop(heap)
        places = free(tune)
        if len(places) < (2 if len(tune) >= LONG else REPEATS) or any(tune[-len(other):] == other or other[-len(tune):] == tune for other, *_ in out):
            continue
        now = -len(places) * (len(tune) - 2)
        if now > worth:
            heappush(heap, (now, i, tune))
            continue
        for run, start, stop, *_ in places:
            runs[run] |= set(range(start, stop))
        out.append((tune, [place[3] for place in places], [place[4:] for place in places]))
    return out
