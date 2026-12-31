"""Reads text typed with the EZ fonts of St. Anthony's Monastery as the neume names of src/neumes.ts.

The keys are those of EZ-CharacterTables.pdf in the monastery's font package. web/ez.ts is the way back.
"""

FONTS = {'EZPsaltica': 'p', 'EZFthora': 'f', 'EZSpecial-I': 's', 'EZSpecial-II': 't', 'EZOxeia': 'x'}

NEUMES = {('p', key): (name, []) for key, name in {
    '!': 'apostrophos', '@': 'elafron', '_': 'synecheia-elafron', ')': 'yporroi', '#': 'elafron-apostrophos',
    '$': 'chamili', '%': 'chamili-apostrophos', '^': 'chamili-elafron', '&': 'chamili-elafron-apostrophos', '*': 'chamili-chamili',
    '0': 'ison', '1': 'oligon', 'q': 'petasti', '`': 'kentimata', '+': 'stavros',
    'p': 'petasti-ison', 'w': 'petasti-oligon', 'Q': 'petasti-apostrophos', 'W': 'petasti-elafron', 'E': 'petasti-elafron-apostrophos',
    '2': 'oligon-kentima', '3': 'oligon-kentima-above', '4': 'oligon-ypsili-right', '5': 'oligon-ypsili-left',
    '6': 'oligon-kentima-ypsili-right', '7': 'oligon-kentima-ypsili-above', '8': 'oligon-ypsili-ypsili',
    'e': 'petasti-kentima-above', 'r': 'petasti-ypsili-right', 't': 'petasti-ypsili-left',
    'y': 'petasti-kentima-ypsili-right', 'u': 'petasti-kentima-ypsili-above', 'i': 'petasti-ypsili-ypsili',
    'P': 'ison-kentimata', 'O': 'oligon-kentimata', '×': 'oligon-kentimata', 'o': 'kentimata-oligon', 'Î': 'kentimata-oligon',
    'U': 'apostrophos-kentimata', 'Y': 'elafron-kentimata', 'T': 'elafron-apostrophos-kentimata',
    'I': 'apostrophos',  # on an ὀλίγον that only carries it
}.items()}
NEUMES |= {
    ('p', '-'): ('yporroi', ['gorgon']), ('p', '='): ('oligon-kentima', ['antikenoma']),
    ('p', 'l'): ('oligon-kentimata', ['gorgon']), ('p', 'L'): ('oligon-kentimata', ['digorgon']),
    ('s', 'O'): ('apostrophos-syndesmos', []), ('s', 't'): ('yporroi-kentimata', []), ('s', '5'): ('yporroi-kentimata', ['gorgon']),
    ('s', 'y'): ('synecheia-elafron-kentimata', []), ('s', 'u'): ('oligon-ypsili-right-kentimata', []), ('s', 'i'): ('oligon-ypsili-left-kentimata', []),
    ('s', 'o'): ('kentimata-oligon', ['antikenoma', 'apli']), ('s', '='): ('oligon-kentima', ['antikenoma', 'apli']),
    ('s', 'G'): ('yporroi', []), ('s', '-'): ('yporroi', ['digorgon']), ('s', '['): ('yporroi', ['trigorgon']),
    ('s', ']'): ('yporroi', ['gorgon-dot-left']), ('s', '}'): ('yporroi', ['gorgon-dot-right']),
    ('t', '9'): ('ison', []),
}
SIGNS = {(font, key): name for font, keys, name in [
    ('p', 'sSÐøxX', 'gorgon'), ('s', '$`', 'gorgon'), ('p', 'hH', 'gorgon-dot-left'), ('s', '#*', 'gorgon-dot-left'), ('s', 'hH', 'gorgon-dot-right'),
    ('p', 'dDä', 'digorgon'), ('s', 'g', 'digorgon'), ('s', 'dD.', 'digorgon-dot-left'), ('s', 'kK', 'digorgon-dot-above'), ('s', 'cC', 'digorgon-dot-right'),
    ('p', 'fF', 'trigorgon'), ('s', '>|', 'trigorgon'), ('p', 'g', 'argon'), ('p', 'G', 'diargon'), ('s', 'J', 'triargon'),
    ('p', 'aAzZ\x7f', 'klasma'), ('s', '~', 'klasma'), ('p', ';:', 'apli'), ('s', 'j', 'apli'), ('p', 'kK', 'dipli'), ('s', ';:', 'tripli'),
    ('p', "'\x91\x92", 'psifiston'), ('p', '"}', 'antikenoma'), ('p', '[{', 'omalon'), ('p', ']', 'eteron'), ('x', 'n', 'endofonon'),
    ('f', '+=', 'diesis2'), ('f', '}]', 'diesis4'), ('f', ':;', 'diesis6'), ('f', '_-', 'yfesi2'), ('f', '{[', 'yfesi4'), ('f', '"\'', 'yfesi6'), ('f', '5%tT', 'yfesi-geniki'),
] for key in keys}
SIGNS |= {('f', key): f'@{name}' for keys, name in [
    ('dDzZ', 'diatonic:ni'), ('fFaA', 'diatonic:pa'), ('gG', 'diatonic:vou'), ('hH', 'diatonic:ga'), ('jJsS', 'diatonic:di'), ('kKxX', 'diatonic:ke'), ('lL', 'diatonic:zo'),
    ('7&uU', "diatonic:ni'"), ('2@wW', 'soft:di'), ('4$rR\xa9', 'soft:ke'), ('6^yY', 'hard:di'), ('1!qQ', 'hard:pa'), ('0)pP', 'enharmonic:ga'),
    ('8*iI', 'zygos'), ('9(oO', 'kliton'), ('`~', 'spathi'),
] for key in keys}
CALLED = {('f', key): note for keys, note in [('cC', 'ni'), ('vV', 'pa'), ('bB?', 'vou'), ('nN', 'ga'), ('mM/', 'di'), (',<', 'ke'), ('.>', 'zo')] for key in keys}  # the note that a φθορά makes of this one
RESTS = {'apli': 1, 'dipli': 2, 'tripli': 3}  # §26: the dots of a βαρεῖα without a neume
LETTERS = {'c': 'ni', 'v': 'pa', 'b': 'vou', 'n': 'ga', 'm': 'di', ',': 'ke', '.': 'zo'}
LOW_LETTERS = {'n': 'ga', 'm': 'di', ',': 'ke'}
STATIONS = set('CVBNM?><')
SKIPPED = {('p', key) for key in 'Jjº'} | {('s', key) for key in 'xXzZsSaAlL\'"'}  # bars, speeds and coronas; ties and the letters of the ἴσον are in font t

MOVES = {
    'ison': [0], 'oligon': [1], 'petasti': [1], 'kentimata': [1], 'apostrophos': [-1], 'elafron': [-2], 'chamili': [-4], 'yporroi': [-1, -1],
    'synecheia-elafron': [-1, -1], 'apostrophos-syndesmos': [-1, -1], 'elafron-apostrophos': [-3], 'chamili-apostrophos': [-5],
    'chamili-elafron': [-6], 'chamili-elafron-apostrophos': [-7], 'chamili-chamili': [-8], 'petasti-ison': [0], 'petasti-oligon': [2],
    'petasti-apostrophos': [-1], 'petasti-elafron': [-2], 'petasti-elafron-apostrophos': [-3], 'ison-kentimata': [0, 1], 'oligon-kentimata': [1, 1],
    'apostrophos-kentimata': [-1, 1], 'elafron-kentimata': [-2, 1], 'elafron-apostrophos-kentimata': [-3, 1],
    'synecheia-elafron-kentimata': [-1, -1, 1], 'kentimata-oligon': [1, 1], 'yporroi-kentimata': [-1, -1, 1], 'stavros': [],
}
for leap, steps in {'kentima': 2, 'kentima-above': 3, 'ypsili-right': 4, 'ypsili-left': 5, 'kentima-ypsili-right': 6, 'kentima-ypsili-above': 7, 'ypsili-ypsili': 8}.items():
    MOVES |= {f'oligon-{leap}': [steps], f'petasti-{leap}': [steps], f'oligon-{leap}-kentimata': [steps, 1]}

NOTES = ['ni', 'pa', 'vou', 'ga', 'di', 'ke', 'zo']


def step(note):
    return NOTES.index(note.rstrip(",'")) + 7 * (note.count("'") - note.count(','))


def key_of(char):
    """The key that types a character of a symbol font."""
    return chr(ord(char) - 0xF000) if 0xF000 <= ord(char) < 0xF100 else char


def read(typed):
    """[(font, key)] to dictionaries: a μαρτυρία has `note` and `sign`, the key under its letter, which tells the scale, and `phthora` if one stands over it; a neume `name`, `signs` and `under`, what is typed below it; a rest `rest`; what else there is is `unknown`."""
    out, neume, vareia, early, i = [], None, False, [], 0
    typed = [(font, key) for font, key in typed if key.strip() and (font, key) not in SKIPPED and (font != 't' or key == '9')]
    while i < len(typed):
        font, key = typed[i]
        i += 1
        if font == '':  # a syllable
            if neume:
                neume['under'] += key
        elif font in 'ps' and (key in STATIONS or key in (LETTERS if font == 'p' else LOW_LETTERS)):
            keys = [(font, key)]  # a letter with its sign under it, or for a low note over it
            while i < len(typed) and typed[i][0] in 'ps' and (typed[i][1] in STATIONS or typed[i][1] == '/'):
                keys.append(typed[i])
                i += 1
            if key in STATIONS and i < len(typed) and typed[i][0] in 'ps' and typed[i][1] in (LETTERS if typed[i][0] == 'p' else LOW_LETTERS):
                keys.append(typed[i])
                i += 1
            letter = next((LETTERS[k] for _, k in keys if k in LETTERS), None)
            low = key in STATIONS or font == 's'
            high = "'" * (any(k == '/' for _, k in keys) and letter != 'zo')  # the Ζω above Κε is our plain zo
            sign = ''.join(k for _, k in keys if k in STATIONS).replace('<', '' if ('p', '?') not in keys else '<')
            out.append({'note': letter + (',' if low else '') + high, 'sign': sign} if letter else {'unknown': font + key})
            neume, vareia = None, False
        elif (font, key) == ('p', '\\'):
            neume, vareia = None, True
        elif (font, key) == ('p', '|'):
            neume, vareia = None, False
            out.append({'rest': 1})
        elif (font, key) == ('p', '~') and neume and neume['name'] == 'oligon':
            neume['name'] = 'oligon-kentima'  # a κέντημα put beside the ὀλίγον
        elif (font, key) in NEUMES:
            name, signs = NEUMES[font, key]
            neume = {'name': name, 'signs': ['vareia'] * vareia + signs + early, 'under': ''}
            vareia, early = False, []
            out.append(neume)
        elif (font, key) in SIGNS and vareia and SIGNS[font, key] in RESTS:
            out.append({'rest': RESTS[SIGNS[font, key]]})
            vareia = False
        elif (font, key) in SIGNS and neume:
            neume['signs'].append(SIGNS[font, key])
        elif (font, key) in CALLED:
            signs = neume['signs'] if neume else []
            at = next((i for i, sign in enumerate(signs) if ':' in sign), None)
            if at is not None:
                signs[at] = f"{signs[at].split(':')[0]}:{CALLED[font, key]}"
        elif out and 'note' in out[-1] and SIGNS.get((font, key), '').startswith('@'):
            out[-1]['phthora' if out[-1]['sign'] else 'sign'] = SIGNS[font, key]  # under a letter alone it is the sign itself
        elif font == 'f' and (font, key) in SIGNS:
            early = [SIGNS[font, key]]  # it stands a little before its neume
        else:
            out.append({'unknown': font + key})
    return out


def follows(line):
    """Whether the neumes lead from the first μαρτυρία to the last one. The octave of a μαρτυρία is not always written."""
    at = step(line[0]['note'])
    at += sum(sum(MOVES[item['name']]) for item in line if 'name' in item)
    return not any('unknown' in item for item in line) and (at - step(line[-1]['note'])) % 7 == 0


LENGTHS = {'klasma': 1, 'apli': 1, 'dipli': 2, 'tripli': 3}
ARGA = {'argon': 1, 'diargon': 2, 'triargon': 3}


def melody(line, phthorai=False):
    """[(step, beats, division)], the same for every spelling of one melody. With its φθορές if asked: a fourth place for the one on that note."""
    at, out = step(line[0]['note']), []
    for item in line:
        if 'rest' in item:
            out.append(['rest', item['rest'], next(iter(item.get('signs', [])), ''), *[''] * phthorai])
        if 'name' not in item:
            continue
        name, first = item['name'], len(out)
        for move in MOVES[name]:
            at += move
            out.append([at, 1, ''])
        if name == 'stavros':
            out.append(['rest', 1, name, *[''] * phthorai])
            continue
        long = first + (name in ('yporroi', 'synecheia-elafron', 'apostrophos-syndesmos', 'kentimata-oligon', 'synecheia-elafron-kentimata'))
        divided = first + (2 if name == 'synecheia-elafron-kentimata' else name.endswith('-kentimata') and name != 'yporroi-kentimata' or name == 'apostrophos-syndesmos')
        if name.startswith('synecheia'):
            out[first][2] = 'gorgon'
        for sign in item['signs']:
            if sign in LENGTHS:
                out[long][1] += LENGTHS[sign]
            elif sign in ARGA:
                out[first][2] = 'gorgon'
                out[long][1] += ARGA[sign]
            elif 'gorgon' in sign:
                out[divided][2] = sign
        if phthorai:
            for entry in out[first:]:
                entry.append(next((sign for sign in item['signs'] if sign[0] == '@'), '') if entry is out[-1] else '')
    return tuple(map(tuple, out))
