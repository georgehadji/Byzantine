# The traditional melodies

This page has two parts: the sixteen melodies read from a scan of 1905, and [the thirty old melodies](#thirty-old-melodies-from-two-newer-books) read from two books of 2020.

The sixteen are two for each ἦχος: the resurrectional ἀπολυτίκιον, in the short (σύντομον) melodies of the Patriarchal tradition, and a hymn of Saturday vespers in the sticheraric ones.

**Source.** *Ἀναστασιματάριον νέον ἀργὸν καὶ σύντομον*, Πέτρου Λαμπαδαρίου τοῦ Πελοποννησίου and Ἰωάννου Πρωτοψάλτου, Patriarchal Press, Constantinople 1905: [scan at the Internet Archive](https://archive.org/details/anastasimatario00petrgoog), from the University of Michigan.

**Why it can be used.** Petros died about 1777 and Ioannes in 1866. The edition is from 1905, and the Archive lists it as not in copyright. The neumes were read from the scan itself; no modern edition or its layout was copied.

The ἀπολυτίκια (`-apolytikion`):

| Ἦχος | Hymn | Page | Ends on |
|---|---|---|---|
| Α΄ | Τοῦ λίθου σφραγισθέντος | 13 | Πα |
| Β΄ | Ὅτε κατῆλθες πρὸς τὸν θάνατον | 65-66 | Δι |
| Γ΄ | Εὐφραινέσθω τὰ οὐράνια | 115 | Γα |
| Δ΄ | Τὸ φαιδρὸν τῆς Ἀναστάσεως κήρυγμα | 172 | Βου |
| πλ. Α΄ | Τὸν συνάναρχον Λόγον | 224 | Κε |
| πλ. Β΄ | Ἀγγελικαὶ δυνάμεις | 277 | Βου |
| Βαρύς | Κατέλυσας τῷ Σταυρῷ σου | 326 | Γα |
| πλ. Δ΄ | Ἐξ ὕψους κατῆλθες ὁ εὔσπλαγχνος | 395 | Γα as Νη |

The hymns of vespers (`-kekragarion`, `-katefthynthito`, `-sticheron`):

| Ἦχος | Hymn | Page | Ends on |
|---|---|---|---|
| Α΄ | Κατευθυνθήτω ἡ προσευχή μου | 2 | Πα |
| Β΄ | Κύριε, ἐκέκραξα | 55 | Δι |
| Γ΄ | Τῷ σῷ Σταυρῷ, Χριστὲ Σωτήρ | 107 | Γα |
| Δ΄ | Κύριε, ἐκέκραξα | 159 | Βου |
| πλ. Α΄ | Κύριε, ἐκέκραξα | 209 | Δι |
| πλ. Β΄ | Κύριε, ἐκέκραξα | 263 | Πα |
| Βαρύς | Κύριε, ἐκέκραξα | 314 | Γα |
| πλ. Δ΄ | Ἑσπερινὸν ὕμνον | 387 | Νη |

**Missing pages.** The scan lacks pages 1, 102-103 and 382-383, where «Κύριε, ἐκέκραξα» of Α΄, Γ΄ and πλ. Δ΄ should be. No other scan was found. In their place stand the verse «Κατευθυνθήτω» and the first στιχηρόν of the other two ἦχοι.

## How they were checked

- Every μαρτυρία printed inside the hymns is written in the score, and the engine refuses a score whose neumes do not arrive there. Two readings had to be settled to make this work; they are marked below.
- The Α΄ and Β΄ melodies were compared, note by note, with the examples that come with the Neanes editor. The pitches agree throughout.
- The words stand under the neumes as in the print, and the page on the screen was compared with the scan, hymn by hymn. This showed a ὁμαλόν in Α΄ and Βαρύς that had been read as an ἀντικένωμα, and a missing ἕτερον in Γ΄.
- In the hymns of vespers the accented syllables, small words such as τῷ and πρὸς aside, were checked against the beat. In six of the eight they keep to every second beat from start to end. Α΄ moves by one beat after «ἔπαρσις» and πλ. Β΄ after the second «μου»; both are left as printed. The check settled three marks that the scan shows only in part (13, 14 and 15 below), and otherwise changed nothing.
- No ψάλτης has heard them yet.

## What the book does not say

- **Tempo.** The headings of several ἦχοι ask for a quick χρόνος. The ἀπολυτίκια are set at 168, the slow end of the Committee's ταχεῖα, and the slower hymns of vespers at 100, the slow end of its μετρία.
- **Ἴσον.** None is printed. It holds the base of the ἦχος. In the vesper hymns of Δ΄ and πλ. Α΄, which end on another note, it moves there with the last note.
- **Ἕλξεις.** They follow the Committee, as in [theory.md](theory.md). Where the book prints a φθορά, those of the ἦχος it leads to apply: in the ἀπολυτίκιον of Δ΄ the ones of the soft chromatic scale, in that of πλ. Δ΄ its own, counted from Γα. «Κατευθυνθήτω» (Α΄) has those of the εἱρμολογικόν, which is a choice and not in the book. «Τὸν συνάναρχον Λόγον» (πλ. Α΄) has none, because the Committee gives none that acts in it.

## Which leaps they use

Moves from note to note in the sixteen hymns. The practice drills marked as common (`DRILLS` in `src/exercises.ts`) follow this count. It is a small sample. The two groups of hymns agree on which leaps are common.

| Move | Up | Down |
|---|---|---|
| Step | 475 | 646 |
| Third | 32 | 25 |
| Fourth | 31 | 6 |
| Fifth | 15 | 5 |
| Sixth | 4 | 0 |
| Seventh | 3 | 0 |

After a leap up the melody next moves down by a step (51 of 84) or repeats the note (25). After a leap down it mostly moves up by a step (24 of 36). The drill «Πήδημα και επιστροφή» practises these turns.

## Where the screen differs from the print

- The words have accents, breathings and hyphens. The print has none, and repeats the vowel where a syllable is held; the screen shows a line there.
- A γοργόν printed under a neume is drawn above it.
- Where an ἀπόστροφος hangs under the end of an ἴσον (Γ΄, «λύται» and «σωζόμενον»), the screen writes the two notes side by side. The ὀλίγον that carries an ἀπόστροφος in Β΄ (9 below) is not drawn.
- Each hymn opens with the μαρτυρία of its first note, in place of the printed heading. Δ΄ shows its φθορά on the first neume, because the book has it in the heading.
- The print is black. The screen shows μαρτυρίες, γοργά, φθορές and accidentals in red.

## Doubtful readings, for a ψάλτης

The app shows them in Greek behind the «i» of each hymn, from the `doubt:` lines in `scores/`. Change both together.

1. **Γ΄, «ἐγένετο».** The print has an ἴσον on -νε-, which leaves the melody one step below the Κε of the next two μαρτυρίες. Read as an ὀλίγον, Γα Δι Κε Κε. The missing step could also belong elsewhere in the phrase.
2. **Γ΄, «παρέσχε».** A smudged sign over -ρέ- is read as a γοργόν.
3. **πλ. Β΄, «δόξα σοι».** The two joined ἀπόστροφοι are read as two notes of one beat each. A μαρτυρία on p. 11 of the book confirms the two steps down; the timing is that of the Neanes editor. The hymn then ends on Βου, the base its heading names. The Δι printed after it is taken as the start of the next hymn.
4. **πλ. Δ΄, «ἡμῶν, Κύριε».** The δίεσις stands on the base itself, while elsewhere in the hymn it stands on the note below. Written as printed.
5. **Δ΄, «ἔλεος».** A thin upright stroke before the last note is left out. It may be a βαρεῖα, which is not heard yet.
6. **Δ΄ in the soft chromatic scale, ending on Βου.** This is what the book prints. The Committee describes the short melodies of Δ΄ as diatonic (λέγετος).
7. **Γ΄, γενικὴ ὕφεσις on Κε.** Left out of the sound: it asks for a low Ζω, which the enharmonic scale already has.

In the hymns of vespers:

8. **Plain ὕφεσις and δίεσις.** Read as the smallest ones, 2 μόρια, as in the ἀπολυτίκια.
9. **Β΄, «εἰσάκουσόν» near the end.** An ἀπόστροφος stands over an ὀλίγον with a ψηφιστόν. Read as an ἀπόστροφος, with the ὀλίγον only carrying it.
10. **Γ΄, ὕφεσις on Γα.** It stands there twice, in «Σταυρῷ» and «γένος».
11. **Γ΄, γενικὴ ὕφεσις in «Σωτήρ».** Left out of the sound, as in the ἀπολυτίκιον.
12. **πλ. Β΄, «Κύριε» at the end.** The dot beside the δίεσις is read as an ἁπλῆ. Without it the next γοργόν has no time to take.
13. **πλ. Α΄, «μου· πρόσχες».** The broken sign over the ὑπορροή is read as a δίγοργον.
14. **πλ. Α΄, «δεήσεώς».** A short stroke under the ἴσον of δε- is left out. A γοργόν there would put the accent off the beat.
15. **Βαρύς, «πρόσχες».** Only a dot is left over the κεντήματα. It is read as the foot of a γοργόν.
16. **Βαρύς, last «μου».** A thick spot at the end of the ἀπόστροφος may be an ἁπλῆ. Left out: it would put the accents that follow off the beat.
17. **πλ. Β΄, «τῇ φωνῇ».** The book prints «της φωνη».

# Thirty old melodies from two newer books

**Source.** *Μέγας Ἑσπερινός* (2nd edition) and *Θεία Λειτουργία* (4th edition), collected by Δημήτριος Παπαδόπουλος, Κιλκίς 2020. Each melody names its composer and pages behind its «i».

| Melody | By | Files | Pages |
|---|---|---|---|
| Psalm verses of vespers, eight ἦχοι | Ἰωάννης Πρωτοψάλτης, from the Ἀναστασιματάριον of 1905 | `-stichologia` | Vespers 46-168 |
| Μακαρισμοί, eight ἦχοι | Πέτρος Ἐφέσιος | `-makarismoi` | Liturgy 17-53 |
| Χερουβικόν, eight ἦχοι | Θεόδωρος Φωκαεύς | `-cherouvikon` | Liturgy 171-199 |
| Ἀνοιξαντάρια, πλ. Δ΄ | Θεόδωρος Φωκαεύς | `mode8-anoixantaria` | Vespers 7-18 |
| Μακάριος ἀνήρ, πλ. Δ΄ | Πέτρος Λαμπαδάριος, shortened by Μανουὴλ Πρωτοψάλτης | `mode8-makarios-anir` | Vespers 32-44 |
| Ἄξιόν ἐστιν, Β΄ | Χουρμούζιος Χαρτοφύλαξ | `mode2-axion-chourmouziou` | Liturgy 227-228 |
| Ἄξιόν ἐστιν, Β΄ | old melody | `mode2-axion-archaion` | Liturgy 229-230 |
| Δύναμις, Β΄ | old melody | `mode2-dynamis` | Liturgy 136 |
| Σῶμα Χριστοῦ, Α΄ | Πέτρος Λαμπαδάριος | `mode1-soma-christou` | Liturgy 467-469 |

**Why these.** Their composers died in the 19th century or before. The books hold many melodies by recent composers too; those are left out, and so are the books, their fonts and their layout. The books state no terms of use, so the collector should be asked before the app goes into a store.

## How they were read

The neumes are typed characters in the books, not pictures, so `tools/formulas/melodies.py` reads them exactly, with their φθορές, accidentals, words and ἴσον. The words are printed without accents and with the vowel of a held syllable repeated. `tools/formulas/words/` holds each text as it is written, and the tool finds the neume that begins each syllable.

- Every μαρτυρία is written in the score, and the engine refuses a score whose neumes do not arrive there.
- After a φθορά has gone, the melody must stand at the true pitch of its notes again. All do at their end.
- The second sign of a printed μαρτυρία tells the scale. The tool compares it with the scale the engine has there. The differences that are left are at μαρτυρίες whose own note carries the next φθορά.
- Ten or so words are misprinted in the books («κον» for «σκων»); the tool lists them, and the app shows the right ones.
- No ψάλτης has heard them yet.

## What is not in the books

- **Tempo.** Ours: 168 for the quick melodies, 120 for the ἀνοιξαντάρια and «Μακάριος ἀνήρ», 92 for the other slow ones.
- **Ἴσον.** Where a book prints its letters, they are followed. They are the collector's, not the composer's; «(Μ)» means that the drone sings the melody. Elsewhere it holds the base.
- **Scale of the quick melodies of Β΄ and πλ. Β΄.** The Μακαρισμοί take the exchanged scales of the εἱρμολογικόν (§67), the psalm verses those of the στιχηραρικόν, by the μαρτυρίες the book prints.

## Where the app writes something else

- A πεταστή that only carries descending signs is left out in a few places, where the fonts of the app cannot draw it. The notes stay the same.
- Γ΄, psalm verses, pp. 80 and 82: a γενικὴ δίεσις is left out.
- A δίεσις below κεντήματα that stand under an ὀλίγον, or below an ἀπόστροφος with κεντήματα, is taken for the lower of the two notes, by which it is printed.
- Verses of the Μακαρισμοί whose words stand in the book without neumes are left out.

# A hundred and three old melodies, in every ἦχος and kind

George asked on 31 December 2026 for more melodies of every kind in every ἦχος.

**Sources.** All are typed editions, free to read. The first and the collections are by Λ. Λουκᾶς and Γεράσιμος Μοναχός, at papline.gr.

- *Νέον Ἀναστασιματάριον*, edited by Πέτρος Ἐφέσιος, Bucharest 1820; new edition 2022
- *Δοξαστάριον* of Πέτρος Λαμπαδάριος, Bucharest 1820; newer electronic edition
- *Κεκραγάρια* of Ἰάκωβος Πρωτοψάλτης, 2020
- The collections *Ἡ Πάντερπνος Πανύ*: Δοξολογίαι, Καταβασίαι ἀντὶ τοῦ Ἄξιόν ἐστιν, Καταβασίαι τοῦ ἐνιαυτοῦ, Χερουβικά, Κοινωνικά

| Melody | ἦχοι | By | Files |
|---|---|---|---|
| Κεκραγάριον, 1820 | eight | Πέτρος Λαμπαδάριος | `-kekragarion-1820` |
| Κεκραγάριον, slow | eight | Ἰάκωβος Πρωτοψάλτης | `-kekragarion-iakovou` |
| Δογματικόν | eight | Πέτρος Λαμπαδάριος | `-dogmatikon` |
| Θεοτοκίον of the ἀπολυτίκιον | eight | the Three Teachers | `-theotokion` |
| Καθίσματα | eight | the Three Teachers | `-kathismata` |
| Eleven ἑωθινά | one or two each | Πέτρος Λαμπαδάριος | `-eothinon-1` to `-11` |
| Seventeen δοξαστικά | two each, three in πλ. Δ΄ | Πέτρος Λαμπαδάριος | `-doxastikon-*` |
| Δοξολογία | eight | Πέτρος Λαμπαδάριος | `-doxologia` |
| Eleven καταβασίες | one to three each | Πέτρος Λαμπαδάριος, Ἰωάννης Πρωτοψάλτης, Χουρμούζιος Χαρτοφύλαξ | `-katavasia-*` |
| Χερουβικόν | eight | Πέτρος Λαμπαδάριος; Α΄ Κωνσταντῖνος, Β΄ and πλ. Β΄ Γρηγόριος Πρωτοψάλτης | `-cherouvikon-*` |
| Κοινωνικόν «Αἰνεῖτε» | eight | Πέτρος Λαμπαδάριος; πλ. Β΄ Δανιὴλ Πρωτοψάλτης | `-koinonikon-*` |

**Who composed the Ἀναστασιματάριον.** Its preface says that Πέτρος Λαμπαδάριος left the θεοτοκία and καθίσματα without music, and that the teachers and inventors of the new system set them. The app names them so.

**Why these.** The same rule as for the thirty: composers dead since the 19th century. The editors' own ἴσον and additions, their fonts and their layout are left out. The editors should be asked before the app goes into a store.

They were read as the thirty were; `tools/formulas/pieces.py` says where each stands, and what was left out or corrected. The ἴσον holds the base, and goes to the last note where a melody ends elsewhere. Tempo is ours: 168 for quick melodies, 120 for the καταβασίες, 100 for the στιχηραρικόν, 80 for the κεκραγάρια of Ἰάκωβος, 92 for papadic ones.

## Doubtful places

1. **Δ΄, καθίσματα, «λέγουσαι».** The book prints the μαρτυρία of Βου; the neumes and the next one show Δι.
2. **Δ΄, καθίσματα, and πλ. Β΄, κοινωνικόν.** In one place each a φθορά of the hard chromatic scale is missing, though the next μαρτυρία has that scale. It was added.
3. **Α΄, καθίσματα, and πλ. Δ΄, κοινωνικόν.** A σταυρός was left out: the next neume takes the same half beat from the note before.
4. **Γ΄, δογματικόν, pp. 107-108.** A line that is printed twice stands once.
5. **Β΄, καταβασία.** Only «Ὢ τῶν ὑπὲρ νοῦν» is here, not the verse before it.
6. **πλ. Α΄ and πλ. Δ΄, κοινωνικά.** The ἀπήχημα the book writes before them is left out; the app has its own.
