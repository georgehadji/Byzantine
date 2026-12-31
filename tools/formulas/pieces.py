"""The old melodies that melodies.py takes from the Greek books: where each stands, and what is said of it in the app. See docs/hymns.md."""

PAPADOPOULOS = 'Από τη συλλογή του Δ. Παπαδόπουλου «{}», Κιλκίς 2020'
COLLECTION = 'Από τη συλλογή «Η Πάντερπνος Πανύ: {}» των Λ. Λουκά και Γ. Μοναχού, papline.gr'
# `drones`: the changes of the ἴσον are taken from the book. In the newer collections they are the editors' own, so the drone holds the base there.
BOOKS = {
    'vespers': {'source': PAPADOPOULOS.format('Μέγας Ἑσπερινός'), 'drones': True},
    'liturgy': {'source': PAPADOPOULOS.format('Θεία Λειτουργία'), 'drones': True},
    'anastasimatarion': {'source': 'Νέον Ἀναστασιματάριον, ἔκδοση Πέτρου Ἐφεσίου, Βουκουρέστι 1820, στη νέα έκδοση των Λ. Λουκά και Γ. Μοναχού, papline.gr', 'drones': False},
    'doxastarion': {'source': 'Δοξαστάριον, Βουκουρέστι 1820, στη νεότερη ηλεκτρονική έκδοσή του', 'drones': False},
    'kekragaria': {'source': 'Στην έκδοση των Λ. Λουκά και Γ. Μοναχού, 2020, papline.gr', 'drones': False},
    'doxologies': {'source': COLLECTION.format('Δοξολογίαι'), 'drones': False},
    'katavasies': {'source': COLLECTION.format('Καταβασίαι ἀντὶ τοῦ Ἄξιόν ἐστιν'), 'drones': False},
    'katavasies-year': {'source': COLLECTION.format('Καταβασίαι τοῦ ἐνιαυτοῦ'), 'drones': False},
    'cherouvika': {'source': COLLECTION.format('Χερουβικά'), 'drones': False},
    'koinonika': {'source': COLLECTION.format('Κοινωνικά'), 'drones': False},
}
STARTS = {1: 'pa', 2: 'di', 3: 'ga', 4: 'vou', 5: 'pa', 6: 'pa', 7: 'ga', 8: 'ni'}
SLOW = {4: 'di', 7: 'zo,'}  # where the papadic melodies of an ἦχος begin, if elsewhere
SUNG = {4: 'pa'}  # and the sticheraric ones


def group(kind, title, english, composer, book, style, tempo, places, starts, others={}):
    """The same hymn in the eight ἦχοι. `others`: what is different in one ἦχος."""
    return {f'mode{mode}-{kind}': dict(title=title, english=english, composer=composer, book=book, mode=mode, style=style, tempo=tempo, start=starts.get(mode, STARTS[mode]),
                                      begin=begin, end=end) | others.get(mode, {}) for mode, (begin, end) in enumerate(places, 1)}


def single(mode, title, english, composer, book, style, tempo, begin, end, start=None, **more):
    return dict(title=title, english=english, composer=composer, book=book, mode=mode, style=style, tempo=tempo, start=start or STARTS[mode], begin=begin, end=end) | more


MISPRINT = ('Στο «λέγουσαι» το βιβλίο γράφει μαρτυρία του Βου. Τα σημάδια και η επόμενη μαρτυρία δείχνουν Δι.', 'At “λέγουσαι” the book prints the martyria of Vou. The neumes and the next martyria show Di.')
NO_PHTHORA = ('Σε ένα σημείο το βιβλίο δεν έχει φθορά, αλλά η επόμενη μαρτυρία δείχνει σκληρό χρώμα. Τη βάλαμε εμείς.', 'In one place the book has no fthora, but the next martyria shows the hard chromatic scale. We added it.')


# Only melodies with the name of an old composer above them. Each lies between two places of a book: (page, height).
PIECES = {name: {'branch': None, 'left_out': [], 'corrected': [], 'doubts': [], **piece} for name, piece in {
    **group('stichologia', 'Στιχολογία Ἑσπερινοῦ, Ἰωάννου Πρωτοψάλτου', 'Psalm verses of Vespers, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης, Ἀναστασιματάριον 1905',
            'vespers', 'heirmologic', 168, [
                ((46, 625), (51, 596)), ((63, 560), (68, 667)), ((80, 120), (85, 163)), ((94, 622), (100, 100)),
                ((110, 558), (116, 100)), ((128, 556), (133, 540)), ((147, 430), (153, 100)), ((163, 619), (168, 667))], {5: 'ke'}, {2: {'style': 'sticheraric'}, 6: {'style': 'sticheraric'}}),  # not the exchanged scales of the heirmologic ones (§67)
    **group('makarismoi', 'Μακαρισμοί, Πέτρου Ἐφεσίου', 'Beatitudes, by Petros of Ephesus', 'Πέτρος Ἐφέσιος', 'liturgy', 'heirmologic', 168, [
        ((17, 460), (22, 0)), ((22, 260), (25, 0)), ((25, 272), (30, 0)), ((30, 326), (37, 0)),
        ((37, 326), (41, 0)), ((41, 323), (45, 0)), ((45, 280), (50, 0)), ((50, 313), (54, 0))], {2: 'pa', 5: 'ke', 6: 'di'}),
    **group('cherouvikon', 'Χερουβικόν, Θεοδώρου Φωκαέως', 'Cherubic hymn, by Theodoros Phokaeus', 'Θεόδωρος Φωκαεύς', 'liturgy', 'papadic', 92, [
        ((171, 455), (174, 690)), ((174, 704), (178, 108)), ((178, 118), (181, 412)), ((181, 426), (185, 0)),
        ((185, 131), (188, 670)), ((188, 683), (192, 0)), ((192, 115), (195, 353)), ((195, 367), (199, 390))], SLOW),
    'mode8-anoixantaria': single(8, 'Ἀνοιξαντάρια, Θεοδώρου Φωκαέως', 'Anoixantaria, by Theodoros Phokaeus', 'Θεόδωρος Φωκαεύς, ἀπὸ τὴ Μουσικὴ Συλλογὴ τοῦ Γ. Πρωγάκη',
                                 'vespers', 'papadic', 120, (7, 250), (18, 150)),
    'mode8-makarios-anir': single(8, 'Μακάριος ἀνήρ, Πέτρου Λαμπαδαρίου', 'Blessed is the man, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος, σύντμηση Μανουὴλ Πρωτοψάλτου',
                                  'vespers', 'papadic', 120, (32, 300), (45, 0)),
    'mode2-axion-chourmouziou': single(2, 'Ἄξιόν ἐστιν, Χουρμουζίου Χαρτοφύλακος', 'It is truly meet, by Chourmouzios', 'Χουρμούζιος Χαρτοφύλαξ', 'liturgy', 'papadic', 92, (227, 575), (229, 0)),
    'mode2-axion-archaion': single(2, 'Ἄξιόν ἐστιν, ἀρχαῖον μέλος', 'It is truly meet, old melody', 'ἀρχαῖον μέλος', 'liturgy', 'papadic', 92, (229, 194), (231, 0)),
    'mode2-dynamis': single(2, 'Δύναμις, ἀρχαῖον μέλος', 'Dynamis, old melody', 'ἀρχαῖον μέλος', 'liturgy', 'papadic', 92, (136, 95), (137, 0)),
    'mode1-soma-christou': single(1, 'Σῶμα Χριστοῦ, Πέτρου Λαμπαδαρίου', 'Communion hymn of Easter, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'liturgy', 'papadic', 92, (467, 138), (469, 260)),
    # The Ἀναστασιματάριον of 1820, the first music book in print
    **group('kekragarion-1820', 'Κύριε, ἐκέκραξα (Ἀναστασιματάριον 1820)', 'Lord, I have cried (Anastasimatarion of 1820)', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, [
        ((11, 123), (12, 243)), ((52, 447), (53, 553)), ((95, 91), (96, 243)), ((137, 199), (138, 367)),
        ((183, 123), (184, 243)), ((228, 641), (230, 119)), ((269, 447), (270, 429)), ((308, 323), (309, 429))], SUNG),
    **{f"mode{mode}-dogmatikon": piece for mode, piece in enumerate([
        single(1, 'Τὴν παγκόσμιον δόξαν, δογματικόν', 'The glory of all the world, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (23, 367), (25, 367)),
        single(2, 'Παρῆλθεν ἡ σκιὰ τοῦ νόμου, δογματικόν', 'The shadow of the law has passed, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (65, 429), (66, 739)),
        single(3, 'Πῶς μὴ θαυμάσωμεν, δογματικόν', 'How shall we not wonder, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (107, 367), (109, 367), left_out=[((107, 755), (108, 150))]),
        single(4, 'Ὁ διὰ σὲ θεοπάτωρ προφήτης Δαβίδ, δογματικόν', 'David the prophet, ancestor of God, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (150, 491), (152, 615), 'pa'),
        single(5, 'Ἐν τῇ Ἐρυθρᾷ θαλάσσῃ, δογματικόν', 'In the Red Sea of old, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (196, 367), (198, 243)),
        single(6, 'Τίς μὴ μακαρίσει σε, δογματικόν', 'Who would not call you blessed, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (241, 181), (242, 677)),
        single(7, 'Μήτηρ μὲν ἐγνώσθης, δογματικόν', 'You were known as a mother beyond nature, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (281, 677), (283, 367)),
        single(8, 'Ὁ Βασιλεὺς τῶν οὐρανῶν, δογματικόν', 'The King of Heaven, dogmatikon', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (320, 243), (321, 677)),
    ], 1)},
    **{f"mode{mode}-theotokion": piece for mode, piece in enumerate([
        single(1, 'Τοῦ Γαβριὴλ φθεγξαμένου, θεοτοκίον', 'When Gabriel greeted you, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (30, 695), (31, 543)),
        single(2, 'Πάντα ὑπὲρ ἔννοιαν, θεοτοκίον', 'All your mysteries are beyond thought, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (72, 650), (73, 429), 'di', branch='soft'),
        single(3, 'Σὲ τὴν μεσιτεύσασαν, θεοτοκίον', 'You who mediated our salvation, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (114, 119), (114, 591)),
        single(4, 'Τὸ ἀπ’ αἰῶνος ἀπόκρυφον, θεοτοκίον', 'The mystery hidden from the ages, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (158, 181), (158, 653), branch='soft'),
        single(5, 'Χαῖρε, πύλη Κυρίου, θεοτοκίον', 'Rejoice, gate of the Lord, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (203, 429), (204, 181), 'ke'),
        single(6, 'Ὁ τὴν εὐλογημένην καλέσας, θεοτοκίον', 'You who called your mother blessed, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (247, 491), (248, 243), 'di'),
        single(7, 'Ὡς τῆς ἡμῶν ἀναστάσεως, θεοτοκίον', 'Treasury of our resurrection, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (287, 181), (287, 715)),
        single(8, 'Ὁ δι’ ἡμᾶς γεννηθεὶς ἐκ Παρθένου, θεοτοκίον', 'Born of a virgin for our sake, theotokion', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (326, 277), (327, 119), 'ga', branch='triphonic'),
    ], 1)},
    **{f"mode{mode}-kathismata": piece for mode, piece in enumerate([
        single(1, 'Τὸν τάφον σου, Σωτήρ, καθίσματα', 'The soldiers guarding your tomb, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (31, 591), (33, 367), 'ke', corrected=[((31, 717), {'ison': 'ke'})]),
        single(2, 'Ὁ εὐσχήμων Ἰωσήφ, καθίσματα', 'The noble Joseph, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (73, 477), (75, 491), 'di', branch='soft'),
        single(3, 'Χριστὸς ἐκ νεκρῶν ἐγήγερται, καθίσματα', 'Christ is risen from the dead, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (114, 639), (116, 543)),
        single(4, 'Ἀναβλέψασαι τοῦ τάφου τὴν εἴσοδον, καθίσματα', 'They looked up at the entrance of the tomb, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (158, 701), (161, 181), 'di', branch='soft', corrected=[((159, 230), {'station': 'di'}), ((159, 592), {'verse': 'di', 'signs': {0: '@hard:di'}}), ((160, 168), {'signs': {5: '@hard:di'}})], doubts=[MISPRINT, NO_PHTHORA]),
        single(5, 'Τὸν Σταυρὸν τοῦ Κυρίου, καθίσματα', 'The Cross of the Lord, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (204, 229), (206, 57), 'ke'),
        single(6, 'Τοῦ τάφου ἀνεῳγμένου, καθίσματα', 'When the tomb was opened, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (248, 291), (250, 219), 'di'),
        single(7, 'Ἡ ζωὴ ἐν τῷ τάφῳ, καθίσματα', 'Life lay in the tomb, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (287, 763), (289, 305)),
        single(8, 'Ἀνέστης ἐκ νεκρῶν, καθίσματα', 'You rose from the dead, kathismata', 'Οἱ τρεῖς Διδάσκαλοι τῆς Νέας Μεθόδου', 'anastasimatarion', 'heirmologic', 168, (327, 167), (329, 615), 'ga', corrected=[((327, 300), {'signs': {0: '@diatonic:ni'}, 'ison': 'ga'}), ((327, 724), {'verse': 'ni', 'ison': 'ni'})]),
    ], 1)},
    'mode1-eothinon-1': single(1, 'Εἰς τὸ ὄρος, ἑωθινὸν α΄', 'To the mountain, morning doxastikon 1', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (351, 639), (353, 177)),
    'mode2-eothinon-2': single(2, 'Μετὰ μύρων, ἑωθινὸν β΄', 'With myrrh the women came, morning doxastikon 2', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (354, 639), (356, 305)),
    'mode3-eothinon-3': single(3, 'Τῆς Μαγδαληνῆς Μαρίας, ἑωθινὸν γ΄', 'Mary Magdalene brought the news, morning doxastikon 3', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (358, 57), (359, 553)),
    'mode4-eothinon-4': single(4, 'Ὄρθρος ἦν βαθύς, ἑωθινὸν δ΄', 'It was early dawn, morning doxastikon 4', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (361, 305), (363, 119), 'pa'),
    'mode5-eothinon-5': single(5, 'Ὢ τῶν σοφῶν σου κριμάτων, ἑωθινὸν ε΄', 'How wise are your judgements, morning doxastikon 5', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (364, 553), (366, 387)),
    'mode6-eothinon-6': single(6, 'Ἡ ὄντως εἰρήνη, ἑωθινὸν ϛ΄', 'You are the true peace, morning doxastikon 6', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (368, 491), (370, 305)),
    'mode7-eothinon-7': single(7, 'Ἰδοὺ σκοτία καὶ πρωΐ, ἑωθινὸν ζ΄', 'It is dark and early, morning doxastikon 7', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (372, 57), (373, 166)),
    'mode8-eothinon-8': single(8, 'Τὰ τῆς Μαρίας δάκρυα, ἑωθινὸν η΄', 'The tears of Mary, morning doxastikon 8', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (374, 605), (376, 305)),
    'mode5-eothinon-9': single(5, 'Ὡς ἐπ’ ἐσχάτων τῶν χρόνων, ἑωθινὸν θ΄', 'In the last of times, morning doxastikon 9', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (377, 714), (379, 417)),
    'mode6-eothinon-10': single(6, 'Μετὰ τὴν εἰς ᾅδου κάθοδον, ἑωθινὸν ι΄', 'After the descent into Hades, morning doxastikon 10', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (381, 166), (382, 677)),
    'mode8-eothinon-11': single(8, 'Φανερῶν ἑαυτόν, ἑωθινὸν ια΄', 'He showed himself, morning doxastikon 11', 'Πέτρος Λαμπαδάριος', 'anastasimatarion', 'sticheraric', 100, (384, 275), (387, 900)),
    # The Δοξαστάριον of Πέτρος Λαμπαδάριος
    'mode1-doxastikon-spyridonos': single(1, 'Ὅσιε πάτερ, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Holy father Spyridon, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (12 Δεκεμβρίου, ἑσπερινός)', 'doxastarion', 'sticheraric', 100, (389, 120), (390, 553)),
    'mode1-doxastikon-prokatharomen': single(1, 'Προκαθάρωμεν ἑαυτούς, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Let us purify ourselves, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Κυριακὴ τῆς Ἀπόκρεω, αἶνοι)', 'doxastarion', 'sticheraric', 100, (480, 539), (482, 181)),
    'mode2-doxastikon-to-ap-aionos': single(2, 'Τὸ ἀπ’ αἰῶνος μυστήριον, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'The mystery from before the ages, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (25 Μαρτίου, αἶνοι)', 'doxastarion', 'sticheraric', 100, (116, 477), (118, 553)),
    'mode2-doxastikon-avgoustou': single(2, 'Αὐγούστου μοναρχήσαντος, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'When Augustus reigned, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (25 Δεκεμβρίου, ἑσπερινός)', 'doxastarion', 'sticheraric', 100, (430, 729), (432, 677)),
    'mode3-doxastikon-andreou': single(3, 'Τὸν συναίμονα Πέτρου, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'The brother of Peter, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (30 Νοεμβρίου, στίχος)', 'doxastarion', 'sticheraric', 100, (344, 353), (345, 739)),
    'mode3-doxastikon-iosif': single(3, 'Ἰωσήφ, εἰπὲ ἡμῖν, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Joseph, tell us, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (24 Δεκεμβρίου, ὥρα γ΄)', 'doxastarion', 'sticheraric', 100, (417, 615), (419, 491)),
    'mode4-doxastikon-georgiou': single(4, 'Τὸν νοερὸν ἀδάμαντα, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'The spiritual adamant, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (23 Ἀπριλίου, στίχος)', 'doxastarion', 'sticheraric', 100, (120, 539), (122, 243), 'pa'),
    'mode4-doxastikon-petrou': single(4, 'Τῷ τριττῷ τῆς ἐρωτήσεως, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'By asking three times, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (29 Ἰουνίου, ἑσπερινός)', 'doxastarion', 'sticheraric', 100, (150, 357), (152, 243), 'pa'),
    'mode5-doxastikon-aneteile': single(5, 'Ἀνέτειλε τὸ ἔαρ, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Spring has dawned, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (23 Ἀπριλίου, αἶνοι)', 'doxastarion', 'sticheraric', 100, (122, 291), (124, 615)),
    'mode5-doxastikon-elkomenos': single(5, 'Ἑλκόμενος ἐπὶ Σταυροῦ, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Dragged to the Cross, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Μεγάλη Παρασκευή, ὥρα γ΄)', 'doxastarion', 'sticheraric', 100, (693, 677), (695, 491)),
    'mode6-doxastikon-christougennon': single(6, 'Δόξα ἐν ὑψίστοις Θεῷ, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Glory to God in the highest, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (26 Δεκεμβρίου, ἑσπερινός)', 'doxastarion', 'sticheraric', 100, (441, 729), (443, 367)),
    'mode6-doxastikon-vaion': single(6, 'Σήμερον ἡ χάρις, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Today the grace of the Spirit, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Κυριακὴ τῶν Βαΐων, ἑσπερινός)', 'doxastarion', 'sticheraric', 100, (541, 452), (542, 615)),
    'mode7-doxastikon-propatoron': single(7, 'Δεῦτε ἅπαντες, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Come, let us all, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Κυριακὴ τῶν Προπατόρων, αἶνοι)', 'doxastarion', 'sticheraric', 100, (387, 229), (388, 739)),
    'mode7-doxastikon-talanton': single(7, 'Ἰδού σοι τὸ τάλαντον, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'See the talent, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Μεγάλη Τρίτη, στίχος)', 'doxastarion', 'sticheraric', 100, (575, 119), (576, 615)),
    'mode8-doxastikon-kassianis': single(8, 'Κύριε, ἡ ἐν πολλαῖς ἁμαρτίαις, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Hymn of Kassiani, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Μεγάλη Τετάρτη, στίχος)', 'doxastarion', 'sticheraric', 100, (588, 119), (591, 367)),
    'mode8-doxastikon-chaire-sion': single(8, 'Χαῖρε καὶ εὐφραίνου, πόλις Σιών, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Rejoice, city of Zion, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Κυριακὴ τῶν Βαΐων ἑσπέρας)', 'doxastarion', 'sticheraric', 100, (548, 677), (550, 119)),
    'mode8-doxastikon-defte-laoi': single(8, 'Δεῦτε λαοί, δοξαστικὸν Πέτρου Λαμπαδαρίου', 'Come, all peoples, doxastikon by Petros Lampadarios', 'Πέτρος Λαμπαδάριος (Κυριακὴ τῆς Πεντηκοστῆς, ἑσπερινός)', 'doxastarion', 'sticheraric', 100, (781, 429), (784, 119)),
    # From the collections of papline.gr
    **group('doxologia', 'Δοξολογία, Πέτρου Λαμπαδαρίου', 'Great doxology, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'doxologies', 'heirmologic', 168, [
        ((9, 14), (15, 14)), ((76, 14), (81, 14)), ((158, 14), (164, 14)), ((227, 14), (232, 14)),
        ((312, 14), (318, 14)), ((416, 14), (421, 14)), ((517, 14), (523, 14)), ((648, 14), (654, 14))], {2: 'pa', 5: 'ke', 6: 'di'}, {6: {'branch': 'hard'}}),
    **group('kekragarion-iakovou', 'Κύριε, ἐκέκραξα, Ἰακώβου Πρωτοψάλτου', 'Lord, I have cried, by Iakovos Protopsaltes', 'Ἰάκωβος Πρωτοψάλτης', 'kekragaria', 'sticheraric', 80, [
        ((3, 16), (8, 16)), ((8, 16), (11, 16)), ((11, 16), (15, 16)), ((15, 16), (19, 16)),
        ((19, 16), (23, 16)), ((23, 16), (27, 16)), ((27, 16), (31, 16)), ((31, 16), (34, 900))], {4: 'di'}, {4: {'left_out': [((15, 0), (15, 200))], 'corrected': [((15, 207), {'ison': 'di'})]}}),
    'mode1-cherouvikon-konstantinou': single(1, 'Χερουβικόν, Κωνσταντίνου Πρωτοψάλτου', 'Cherubic hymn, by Konstantinos Protopsaltes', 'Κωνσταντῖνος Πρωτοψάλτης', 'cherouvika', 'papadic', 92, (16, 181), (18, 677)),
    'mode2-cherouvikon-grigoriou': single(2, 'Χερουβικόν, Γρηγορίου Πρωτοψάλτου', 'Cherubic hymn, by Gregorios Protopsaltes', 'Γρηγόριος Πρωτοψάλτης', 'cherouvika', 'papadic', 92, (46, 292), (48, 675), 'pa', branch='hard'),
    'mode3-cherouvikon-petrou': single(3, 'Χερουβικόν, Πέτρου Λαμπαδαρίου', 'Cherubic hymn, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'cherouvika', 'papadic', 92, (80, 311), (84, 429)),
    'mode4-cherouvikon-petrou': single(4, 'Χερουβικόν, Πέτρου Λαμπαδαρίου', 'Cherubic hymn, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'cherouvika', 'papadic', 92, (124, 303), (126, 677), 'di'),
    'mode5-cherouvikon-petrou': single(5, 'Χερουβικόν, Πέτρου Λαμπαδαρίου', 'Cherubic hymn, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'cherouvika', 'papadic', 92, (167, 292), (170, 367)),
    'mode6-cherouvikon-grigoriou': single(6, 'Χερουβικόν, Γρηγορίου Πρωτοψάλτου', 'Cherubic hymn, by Gregorios Protopsaltes', 'Γρηγόριος Πρωτοψάλτης', 'cherouvika', 'papadic', 92, (205, 303), (207, 677)),
    'mode7-cherouvikon-petrou': single(7, 'Χερουβικόν, Πέτρου Λαμπαδαρίου', 'Cherubic hymn, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'cherouvika', 'papadic', 92, (243, 311), (245, 739), 'zo,'),
    'mode8-cherouvikon-petrou': single(8, 'Χερουβικόν, Πέτρου Λαμπαδαρίου', 'Cherubic hymn, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'cherouvika', 'papadic', 92, (283, 303), (285, 491)),
    'mode1-koinonikon-petrou': single(1, 'Αἰνεῖτε, κοινωνικὸν Πέτρου Λαμπαδαρίου', 'Praise the Lord, communion hymn by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'koinonika', 'papadic', 92, (15, 57), (17, 57)),
    'mode2-koinonikon-petrou': single(2, 'Αἰνεῖτε, κοινωνικὸν Πέτρου Λαμπαδαρίου', 'Praise the Lord, communion hymn by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'koinonika', 'papadic', 92, (58, 57), (60, 57), 'pa', branch='hard'),
    'mode3-koinonikon-petrou': single(3, 'Αἰνεῖτε, κοινωνικὸν Πέτρου Λαμπαδαρίου', 'Praise the Lord, communion hymn by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'koinonika', 'papadic', 92, (98, 57), (100, 57)),
    'mode4-koinonikon-petrou': single(4, 'Αἰνεῖτε, κοινωνικὸν Πέτρου Λαμπαδαρίου', 'Praise the Lord, communion hymn by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'koinonika', 'papadic', 92, (142, 57), (144, 57), 'di'),
    'mode5-koinonikon-petrou': single(5, 'Αἰνεῖτε, κοινωνικὸν Πέτρου Λαμπαδαρίου', 'Praise the Lord, communion hymn by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'koinonika', 'papadic', 92, (191, 57), (193, 57), left_out=[((191, 0), (191, 250))]),
    'mode6-koinonikon-daniil': single(6, 'Αἰνεῖτε, κοινωνικὸν Δανιὴλ Πρωτοψάλτου', 'Praise the Lord, communion hymn by Daniel Protopsaltes', 'Δανιὴλ Πρωτοψάλτης', 'koinonika', 'papadic', 92, (240, 57), (243, 57), corrected=[((241, 664), {'signs': {8: '@hard:di'}})], doubts=[NO_PHTHORA]),
    'mode7-koinonikon-petrou': single(7, 'Αἰνεῖτε, κοινωνικὸν Πέτρου Λαμπαδαρίου', 'Praise the Lord, communion hymn by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'koinonika', 'papadic', 92, (280, 57), (282, 57), 'zo,'),
    'mode8-koinonikon-petrou': single(8, 'Αἰνεῖτε, κοινωνικὸν Πέτρου Λαμπαδαρίου', 'Praise the Lord, communion hymn by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'koinonika', 'papadic', 92, (331, 57), (334, 57), left_out=[((331, 0), (331, 250))]),
    'mode1-katavasia-mystirion': single(1, 'Μυστήριον ξένον, Ἰωάννου Πρωτοψάλτου', 'A strange mystery, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης', 'katavasies', 'heirmologic', 120, (29, 185), (30, 386)),
    'mode1-katavasia-angelos-evoa': single(1, 'Ὁ Ἄγγελος ἐβόα, Ἰωάννου Πρωτοψάλτου', 'The angel cried, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης', 'katavasies', 'heirmologic', 120, (75, 138), (76, 572)),
    'mode1-katavasia-genneai': single(1, 'Αἱ γενεαὶ πᾶσαι, Ἰωάννου Πρωτοψάλτου', 'All generations, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης', 'katavasies', 'heirmologic', 120, (152, 185), (153, 448)),
    'mode2-katavasia-thavmaton': single(2, 'Ὢ τῶν ὑπὲρ νοῦν, Χουρμουζίου Χαρτοφύλακος', 'The wonders of your childbirth, by Chourmouzios', 'Χουρμούζιος Χαρτοφύλαξ', 'katavasies', 'heirmologic', 120, (47, 167), (49, 200), 'vou', branch='soft', left_out=[((47, 0), (48, 200))]),
    'mode3-katavasia-en-nomo': single(3, 'Ἐν νόμῳ σκιᾷ, Ἰωάννου Πρωτοψάλτου', 'In the shadow of the law, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης', 'katavasies', 'heirmologic', 120, (53, 167), (54, 572)),
    'mode4-katavasia-os-empsycho': single(4, 'Ὡς ἐμψύχῳ Θεοῦ κιβωτῷ, Πέτρου Λαμπαδαρίου', 'The living ark of God, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος, καλλωπισμὸς Χουρμουζίου Χαρτοφύλακος', 'katavasies', 'heirmologic', 120, (21, 200), (22, 510)),
    'mode5-katavasia-to-sotiri': single(5, 'Τῷ Σωτῆρι Θεῷ, καταβασίαι Πέτρου Λαμπαδαρίου', 'To God the Saviour, katavasies by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'katavasies-year', 'heirmologic', 120, (1005, 59), (1008, 459), 'ke'),
    'mode6-katavasia-ton-gigenon': single(6, 'Τῶν γηγενῶν, Ἰωάννου Πρωτοψάλτου', 'Who on earth has heard, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης', 'katavasies-year', 'heirmologic', 120, (645, 273), (646, 273), 'pa', branch='hard'),
    'mode6-katavasia-asporou': single(6, 'Ἀσπόρου συλλήψεως, Ἰωάννου Πρωτοψάλτου', 'A birth without seed, by Ioannes Protopsaltes', 'Ἰωάννης Πρωτοψάλτης', 'katavasies-year', 'heirmologic', 120, (683, 335), (684, 335), 'vou'),
    'mode7-katavasia-mi-tis-fthoras': single(7, 'Μὴ τῆς φθορᾶς, Χουρμουζίου Χαρτοφύλακος', 'You who gave birth without corruption, by Chourmouzios', 'Χουρμούζιος Χαρτοφύλαξ', 'katavasies', 'heirmologic', 120, (130, 189), (131, 262), 'zo,', branch='protovarys'),
    'mode8-katavasia-mystikos': single(8, 'Μυστικὸς εἶ, Θεοτόκε, Πέτρου Λαμπαδαρίου', 'You are a mystical paradise, by Petros Lampadarios', 'Πέτρος Λαμπαδάριος', 'katavasies', 'heirmologic', 120, (12, 170), (13, 138)),
}.items()}
