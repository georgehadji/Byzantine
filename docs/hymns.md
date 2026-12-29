# The traditional melodies

The eight resurrectional ἀπολυτίκια, one for each ἦχος, in the short (σύντομον) melodies of the Patriarchal tradition.

**Source.** *Ἀναστασιματάριον νέον ἀργὸν καὶ σύντομον*, Πέτρου Λαμπαδαρίου τοῦ Πελοποννησίου and Ἰωάννου Πρωτοψάλτου, Patriarchal Press, Constantinople 1905: [scan at the Internet Archive](https://archive.org/details/anastasimatario00petrgoog), from the University of Michigan.

**Why it can be used.** Petros died about 1777 and Ioannes in 1866. The edition is from 1905, and the Archive lists it as not in copyright. The neumes were read from the scan itself; no modern edition or its layout was copied.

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

## How they were checked

- Every μαρτυρία printed inside the hymns is written in the score, and the engine refuses a score whose neumes do not arrive there. Two readings had to be settled to make this work; they are marked below.
- The Α΄ and Β΄ melodies were compared, note by note, with the examples that come with the Neanes editor. The pitches agree throughout.
- The words stand under the neumes as in the print, and the page on the screen was compared with the scan, hymn by hymn. This showed a ὁμαλόν in Α΄ and Βαρύς that had been read as an ἀντικένωμα, and a missing ἕτερον in Γ΄. Neither is heard yet.
- No ψάλτης has heard them yet.

## What the book does not say

- **Tempo.** The headings of several ἦχοι ask for a quick χρόνος. All eight are set at 168, the slow end of the Committee's ταχεῖα.
- **Ἴσον.** None is printed. It holds the note the hymn ends on.
- **Ἕλξεις.** They follow the Committee, as in [theory.md](theory.md). Where the book prints a φθορά at the start (Δ΄, πλ. Δ΄), no automatic ἕλξις is applied.

## Which leaps they use

Moves from note to note in the eight hymns. The practice drills marked as common (`DRILLS` in `src/exercises.ts`) follow this count. It is a small sample, all of it ἀπολυτίκια.

| Move | Up | Down |
|---|---|---|
| Step | 211 | 276 |
| Third | 16 | 12 |
| Fourth | 12 | 4 |
| Fifth | 8 | 3 |
| Sixth | 1 | 0 |
| Seventh | 1 | 0 |

After a leap up the melody next moves down by a step (19 of 38) or repeats the note (17). After a leap down it mostly moves up by a step (14 of 19). The drill «Πήδημα και επιστροφή» practises these turns.

## Where the screen differs from the print

- The words have accents, breathings and hyphens. The print has none, and repeats the vowel where a syllable is held; the screen shows a line there.
- A γοργόν printed under a neume is drawn above it.
- Each hymn opens with the μαρτυρία of its first note, in place of the printed heading. Δ΄ shows its φθορά on the first neume, because the book has it in the heading.
- The print is black. The screen shows μαρτυρίες, γοργά, φθορές and accidentals in red.

## Doubtful readings, for a ψάλτης

1. **Γ΄, «ἐγένετο».** The print has an ἴσον on -νε-, which leaves the melody one step below the Κε of the next two μαρτυρίες. Read as an ὀλίγον, Γα Δι Κε Κε. The missing step could also belong elsewhere in the phrase.
2. **Γ΄, «παρέσχε».** A smudged sign over -ρέ- is read as a γοργόν.
3. **πλ. Β΄, «δόξα σοι».** The two joined ἀπόστροφοι are read as two notes of one beat each. A μαρτυρία on p. 11 of the book confirms the two steps down; the timing is that of the Neanes editor. The hymn then ends on Βου, the base its heading names. The Δι printed after it is taken as the start of the next hymn.
4. **πλ. Δ΄, «ἡμῶν, Κύριε».** The δίεσις stands on the base itself, while elsewhere in the hymn it stands on the note below. Written as printed.
5. **Δ΄, «ἔλεος».** A thin upright stroke before the last note is left out. It may be a βαρεῖα, which is not heard yet.
6. **Δ΄ in the soft chromatic scale, ending on Βου.** This is what the book prints. The Committee describes the short melodies of Δ΄ as diatonic (λέγετος).
7. **Γ΄, γενικὴ ὕφεσις on Κε.** Left out of the sound: it asks for a low Ζω, which the enharmonic scale already has.
