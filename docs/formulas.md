# The θέσεις

A θέση is a short melodic formula. Traditional hymns are made of them, and each ἦχος and each kind of melody has its own. The app has 1,380 of them on a page of their own, which opens from «Διάλεξε μέλος»: for each ἦχος the kinds of melody and its branches, and in each of these groups by the note where the θέση ends. The 174 that a φθορά or a χρόα leads to another scale stand together after the others. They open and play like any melody.

| Kind | In the app | Where the formulas come from | Where they were counted |
| --- | --- | --- | --- |
| Quick (σύντομο) | 12 to 37 for each ἦχος | found in the books; for Β΄, πλ. Α΄ and πλ. Β΄ also the monastery's lists of verses | psalm verses of Vespers, Τυπικά, Μακαρισμοί, Ἀντίφωνα; the monastery's scores |
| Heirmologic | 23 to 44 | the monastery's lists | the monastery's scores; ἀπολυτίκια and κοντάκια of the books |
| Slow heirmologic | 5 to 9, only Α΄, Δ΄ and πλ. Δ΄ | found in the books | slow καταβασίες |
| Sticheraric | 41 to 52 | the monastery's lists | the monastery's scores; κεκραγάρια, στιχηρά, δογματικά and ἀπόστιχα of the books |
| Papadic | 22 to 47 | the monastery's lists; found in the books | the old hymns that the lists name; the monastery's χερουβικά, κοινωνικά and slow ἀλληλουάρια; χερουβικά and κοινωνικά of the books |

The branches are melodies of an ἦχος that have another scale or another base than its others of the same kind. Each has a list of its own at the monastery and a table of its own here:

| Branch | Kind | In the app | Scale |
| --- | --- | --- | --- |
| Α΄ τετράφωνος | papadic | 33 | that of Α΄, with the melody around Κε |
| Β΄ in the soft chromatic scale | heirmologic | 24 | soft chromatic on Δι |
| Β΄ in the hard chromatic scale | papadic | 50 | hard chromatic on Πα |
| Δ΄ in the soft chromatic scale | heirmologic | 31 | soft chromatic on Δι |
| Λέγετος | papadic | 42 | diatonic on Βου |
| πλ. Β΄ in the soft chromatic scale | sticheraric | 20 | soft chromatic on Δι |
| Πρωτόβαρυς | heirmologic, sticheraric | 20, 20 | diatonic on the low Ζω |
| πλ. Δ΄ τρίφωνος | heirmologic | 20 | diatonic, with Γα as Νη |

## Sources

- The lists: *Byzantine Music Formulae*, St. Anthony's Greek Orthodox Monastery, Arizona, version 2.0, © 2010, from the monastery's [page of formulas](https://stanthonysmonastery.org/pages/byzantine-music-formulae). The monastery collected more than 10,000 of them from the traditional books.
- The papadic lists: the monastery's [Papadic Formulae](https://stanthonysmonastery.org/pages/papadic-formulae), gathered from 758 old compositions. Beside most formulas stands the hymn it was found in.
- The monastery's scores: its own settings in Byzantine notation of Vespers, Orthros, the Menaion and [the Liturgy](https://stanthonysmonastery.org/pages/divine-liturgy-byzantine-notation), from the same site. Their words are English, set to the traditional formulas.
- The books: Μέγας Ἑσπερινός and Θεία Λειτουργία, collected by Δημήτριος Παπαδόπουλος, Κιλκίς 2020. They hold old and recent melodies with Greek words. Only what recurs in them is here; some of the old melodies themselves are in [hymns.md](hymns.md).

**Rights.** The monastery's site states no terms for using the formulas elsewhere, and the books state none either. Ask the monastery before the app goes to a store, together with the question about its fonts.

## How they were chosen

`tools/formulas/pick.py` does all of it, and its first lines say how to run it again.

1. The lists are typed in the EZ fonts and the books in the BZ fonts. `tools/formulas/ez.py` and `bz.py` turn the keys into the neume names of `scores/`. A phrase is used only if its neumes lead from its first μαρτυρία to its last: 9,699 of 10,204 phrases in the monastery's scores, and 2,696 of 2,795 in the books.
2. **From the lists.** A formula counts where it ends a phrase, at a μαρτυρία or on a note of two beats or more. Two spellings of one melody are the same formula. Where several formulas end at one place, the longest counts. For each ἦχος and kind up to forty are taken: first those that stand in two pieces or more, the most frequent first, then those that were found in one. They have five notes or more, and none is the end of another. A papadic formula must stand in two pieces, of which the hymn that the list names is one; it is not taken if it is the end of one from the books.
3. **From the books** (`tools/formulas/books.py`), for the quick, the slow heirmologic and the papadic kind. Every stretch of 5 to 24 notes that ends in the same way, and in the quick and slow heirmologic kinds begins with a syllable or after a rest, is compared with all the others. The one that covers most of the melodies is taken, then the next from what is left. It must come back three times, or twice if it has eight notes or more. The spelling shown is the most usual one.
4. The lists print one μαρτυρία for the low Ζω and the high one. The other end of the formula tells which it is, or else how high the melody lies.
5. A formula that the engine cannot play is left out: four papadic ones, whose divided beats stand beside a σταυρός in a way it does not know.
6. **The branches.** Their formulas are counted in the same way, but only in phrases that stand between μαρτυρίες as in the list of the branch, because the sign under the letter tells the scale. The scores hold few melodies of some branches. Their tables are filled up to twenty from the list itself, first with those that close like many others of the list. Such a row says `0 0`, and the app says that it is from the list only.
7. **With a φθορά.** Up to twenty more for each table, counted with their φθορές: the same notes without the φθορά are another formula. Of the papadic ones, and of the papadic branches, so few stand in two hymns that the hymn named by the list is enough, if they have 24 notes or fewer. A φθορά printed over the first μαρτυρία stands here on the first neume, which repeats that note.
8. **The scale is checked.** For the formulas of 6 and 7 `pick.py` compares the sign under each of the two μαρτυρίες with the one that our theory gives there. Where they differ the formula is left out. Of the 10,806 formulas in the lists of the eight ἦχοι themselves the engine plays 10,366, and in 96% of those both signs agree.
9. Where a φθορά leads out of the ἦχος, the books are not counted until the melody is back. The μαρτυρίες tell that too: their second sign gives the scale.

The ἦχος of a melody is the one in its heading or file number. The kind of the monastery's scores is measured: more than 10.5% of the notes under a γοργόν or its like is sticheraric. In the books it is known from what the hymn is.

**Numbers.** The first field of a row is its number. The app keeps the user's favourites by it, so a θέση never changes its number, and a new one takes the next free number. `pick.py` sees to that when it is run again.

## What to keep in mind

- A formula that was found once is in the monastery's list and in one of the pieces that were counted. That it is traditional rests on the list, not on our count.
- The papadic lists name some hymns twice, from two editions. Such a pair counts as two pieces.
- The mined kinds rest on few pages, so their counts are small. They say what comes back in these books, not what a teacher would list first.
- A papadic formula of two times is often a whole melodic line that one hymn repeats.
- Most formulas with a φθορά, and most of those in the papadic branches, stand in one hymn. They show how a φθορά is used, not what is frequent.
- Left out: formulas with two φθορές on one neume, the ἀνοιξαντάρια, which move faster than the other papadic melodies, and the Μακαρισμοί of Β΄ and πλ. Β΄, whose scale is not that of the psalm verses.
- The syllables of the lists follow the pattern that the monastery prints: «τά» for a stressed syllable, «τα» for the others and for those where the stress is free. The books print no accents, so all the syllables of the mined ones are «τα».
- The speeds are ours: 168 beats a minute for quick and heirmologic, 120 for slow heirmologic, 100 for sticheraric, 92 for papadic.
- The scales and έλξεις are those of the style that the table names. The quick psalm verses of Β΄ and πλ. Β΄ follow the sticheraric one.

## Checks

`test/formulas.test.ts` plays every formula with the engine, which stops if the neumes do not lead to the μαρτυρία, and checks that each branch has formulas in its own scale. No ψάλτης has judged the choice yet.
