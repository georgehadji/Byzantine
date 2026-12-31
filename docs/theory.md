# Theory reference for the engine

This is the written theory the engine is tested against. When code and this page disagree, one of them is a bug.

**Reference theory:** the Patriarchal Music Committee of 1881-83, *Στοιχειώδης Διδασκαλία τῆς Ἐκκλησιαστικῆς Μουσικῆς* (Constantinople, 1888). "§" always means a paragraph of that book. The project owner chose it as the first reference on 29 December 2026; other schools will be added later.

**How it was checked.** The numbers were read from a machine transcription and then compared with the [scan](https://drive.google.com/file/d/1JGgUnkhfjxcepJFYHyOdgu430wjjnQx1/view) for every scale, the neume table, the rhythm signs, the accidentals and the έλξεις. Two items were read only in the transcription and are marked † below.

**Units.** The book divides the octave into 36 τμήματα. The engine uses the usual 72 μόρια, so its numbers are twice the printed ones. This page gives **μόρια** throughout.

## Scales

| Scale | From | Intervals in μόρια | Source |
|---|---|---|---|
| Diatonic | Νη | 12 10 8 12 12 10 8 | §7, §55 |
| Soft chromatic (Β΄) | Νη | 8 14 8 12 8 14 8 | §65 |
| Hard chromatic (πλ. Β΄) | Πα | 6 20 4 12 6 20 4 | §96 |
| Hard chromatic below, diatonic above | Πα | 6 20 4 12 10 8 12 | §96 note 1 |
| Enharmonic (Γ΄, Βαρύς) | Γα | 12 12 6 12 12 12 6 | §73, §104 |
| Diatonic below, enharmonic above (πλ. Α΄) | Πα | 10 8 12 12 6 12 12 | §88 |

χρόες (§122, diagrams on p. 63), measured downwards from Δι for the first two:

- **Ζυγός** on Δι: Νη 18 Πα 4 Βου 16 Γα 4 Δι
- **Κλιτόν** on Δι: Νη 12 Πα 14 Βου 12 Γα 4 Δι
- **Σπάθη**: both neighbours of its note come to 4 μόρια from it

**Pitch.** The engine puts Δι at 196 Hz (Νη about 131 Hz), a common choice for male voices and the default of the Neanes editor. It is one setting. The book's own figures for Νη (256 and 512 παλμοί in different places) do not say plainly which octave or which way of counting vibrations is meant.

## Neumes

Each value is relative to the note before (§14-19, table on p. 37).

| Sign | Steps |
|---|---|
| ἴσον | 0 |
| ὀλίγον, πεταστή, κεντήματα | +1 |
| κέντημα beside or below the ὀλίγον | +2 |
| κέντημα above | +3 |
| ὑψηλή above the end | +4 |
| ὑψηλή above the beginning or middle | +5 |
| κέντημα and ὑψηλή | +6 |
| ὑψηλή over κέντημα | +7 |
| ἀπόστροφος | −1 |
| ὑπορροή | −1, −1 (two notes) |
| ἐλαφρόν | −2 |
| ἐλαφρόν with ἀπόστροφος | −3 |
| χαμηλή | −4 |
| χαμηλή with ἀπόστροφος / ἐλαφρόν / both | −5 / −6 / −7 |

On a πεταστή an ὀλίγον adds its step (+2 together), a κέντημα above gives +3, and an ἴσον or ἀπόστροφος keeps its own value. These and the joined ἀπόστροφοι (−1, −1) were read from the 1905 Αναστασιματάριον, where the μαρτυρίες confirm them ([hymns.md](hymns.md)), not from the Committee's table. A γοργόν or ἁπλῆ on the joined ἀπόστροφοι is given to the second one: in a computer-set Δοξαστάριον all 826 γοργά counted on this neume stand over the lower, second ἀπόστροφος. No rule for it was found in a theory book, so a ψάλτης should confirm it.

Κεντήματα above a sign sound after it; below an ὀλίγον they sound before it, as the book's own analysis of the ἀργόν shows (§25).

## Rhythm

Every sign lasts one beat (§20).

| Sign | Effect | Source |
|---|---|---|
| ἁπλῆ, διπλῆ, τριπλῆ | +1, +2, +3 beats; under ὑπορροή they lengthen its second note | §21 |
| κλάσμα | +1 beat | §21 |
| γοργόν | the previous note and this one share a beat, ½ + ½ | §22 |
| γοργόν, dot before / after | ¾ + ¼ / ¼ + ¾ | §22 |
| δίγοργον | ⅓ ⅓ ⅓ | §23 |
| δίγοργον, dot before / after / above | ½ ¼ ¼ / ¼ ¼ ½ / ¼ ½ ¼ | §23 |
| τρίγοργον | ¼ ¼ ¼ ¼ | §24 |
| ἀργόν, δίαργον, τρίαργον | γοργόν on the κεντήματα, and the ὀλίγον gains 1, 2, 3 beats | §25 |
| βαρεῖα with dots | silence of one beat per dot | §26 |
| σταυρός | half a beat of silence, taken from the note before | §27 |

From Melling rather than the Committee: a γοργόν on ὑπορροή belongs to its first note, the συνεχὲς ἐλαφρόν carries an unwritten γοργόν on its first note, and a γοργόν at the very start shortens only its own note.

Tempo in beats per minute † (§10): βραδεῖα 56-80, μέση 80-100, μετρία 100-168, ταχεῖα 168-208.

## The eight ἦχοι and their ἕλξεις

An ἕλξις is an automatic shift that depends on where the melody goes. Plus is sharper.

| Ἦχος | Base | Ἕλξεις applied | Source |
|---|---|---|---|
| Α΄ παπ. | Πα | Δι −4 when the melody dwells on Γα and does not pass Δι | §60 |
| Α΄ στιχ. | Πα | The same, and those of the εἱρμολογικόν, except Γα +8 where the melody dwells on Γα | §60; **not in the book** (see below) |
| Α΄ εἱρμ. | Πα | Βου +2 and Γα +8 rising; Ζω −6 as the peak, and falling from above | §59 |
| Β΄ στιχ., παπ. | Δι | Γα +4 rising | §68 |
| Γ΄ | Γα | Βου +2 rising | §76 |
| Γ΄ παπ. | Γα as Νη | as πλ. Δ΄ | p. 53 note 1 |
| Δ΄ στιχ. | Πα | Γα +2 rising † | §83 |
| Δ΄ εἱρμ. (λέγετος) | Βου | Πα +6 rising *(mostly)*; Ζω −2 when touched before turning down | §83 |
| Δ΄ παπ. (ἅγια) | Δι | Κε +2 *(mostly)*, +4 when the melody dwells on Ζω; Γα +8 rising | §83 |
| πλ. Α΄ στιχ., παπ. | Πα | Ζω −6 falling, if the melody does not pass it | §91 |
| πλ. Α΄ εἱρμ. | Κε as Πα | Ζω −6 when the phrase ends on Πα | §91 |
| πλ. Β΄ στιχ., παπ. | Πα | Γα +2 when the melody dwells on Δι, except falling | §99 |
| Βαρύς στιχ., εἱρμ. | Γα | Κε +2 and Πα +2 rising *(mostly)*; Βου +2 rising | §107 |
| Βαρύς παπ. | low Ζω, diatonic | Γα +6 rising; Κε +6 next to Ζω | §107 |
| πλ. Δ΄ | Νη | Πα +2 *(mostly)*, +4 rising; Βου +2, Γα +4, Ζω +4 rising | §114 |

The εἱρμολογικόν of Β΄ uses the scale of πλ. Β΄ and the reverse (p. 52 note 1).

### Branches

Some melodies of an ἦχος have another scale or base than the table gives for their style. A score names such a branch with `branch:`. The scales are the book's. Which melodies take them is told by the μαρτυρίες of the monastery's lists and of the books (see [formulas.md](formulas.md) and [hymns.md](hymns.md)), and the ἕλξεις are those of the ἦχος whose scale it is: the engine's choice.

| Branch | Style | As |
|---|---|---|
| Α΄ `tetraphonic` | papadic | Α΄ papadic |
| Β΄ `soft`, Δ΄ `soft` | heirmologic | πλ. Β΄ heirmologic |
| Β΄ `hard` | papadic | πλ. Β΄ papadic |
| Δ΄ `legetos` | papadic | Δ΄ heirmologic |
| πλ. Β΄ `soft` | sticheraric | Β΄ sticheraric |
| πλ. Β΄ `hard` | heirmologic | πλ. Β΄ papadic |
| Βαρύς `protovarys` | heirmologic, sticheraric | Βαρύς papadic |
| πλ. Δ΄ `triphonic` | heirmologic | πλ. Δ΄ from Γα as Νη (§111) |

### Choices the engine makes where the book speaks to a singer

- **"Rising"** means the next different note is higher; **"falling"**, that it is lower.
- **A phrase** ends at each μαρτυρία. "Does not pass" looks at the highest note of the phrase.
- **"Dwells on"** a note means the phrase spends more time on it than on any other.
- Rules the book calls *mostly* are applied. Rules it calls *sometimes* are not: Γα −2 toward Βου in the λέγετος (§83) and Βου −4 toward Πα in Βαρύς παπαδικός (§107). A score can write them as accidentals.
- A written δίεσις or ὕφεσις replaces the automatic ἕλξις on its note.
- **Under a φθορά** the ἕλξεις of the ἦχος it leads to apply, by the names it gives. The book calls a φθορά the passing of the melody from one ἦχος to another, or a change of base (§118), and lists which belong to each ἦχος (§119). It does not say in so many words that the ἕλξεις go along; the engine concludes it. A φθορά of the ἦχος's own scale only moves the base, so its own ἕλξεις stay: §111 names «Ἐξ ὕψους κατῆλθες» as πλ. Δ΄ on Γα with the intervals from Νη.
- In the εἱρμολογικόν the φθορά of Β΄ brings the ἕλξεις of πλ. Β΄ and the reverse, as the ἦχοι themselves do there (§67 note 1).
- **Under a χρόα** no automatic ἕλξις is applied, because the χρόα itself says where the notes around it stand.
- **Some melodies have none.** §52 says that ἕλξεις are rarer in the στιχηραρικόν, and belong above all to the εἱρμολογικόν. For the στιχηραρικόν and the παπαδικόν of Α΄ the book gives only Δι −4 (§60), so most papadic melodies of Α΄ move no note.
- **Beyond the book, in one place.** George chose on 30 December 2026 that the στιχηραρικόν of Α΄ takes over the ἕλξεις of its εἱρμολογικόν (§59). Where the melody dwells on Γα, Γα stays: raised by 8 while Δι is lowered by 4 (§60), it would meet Δι.

## Φθορές and accidentals

- A φθορά keeps the pitch of its note, gives it a new name, and changes the intervals around it until it is released (§120).
- **On a neume of several notes** it stands on the note whose name it carries: over an ὀλίγον with κεντήματα, Κε and Ζω, the φθορά of Κε acts on Κε. If it renames its note, it stands on the last one that is a fourth or a fifth from that name. The printed μαρτυρίες that follow agree.
- **The way back.** The chromatic scales leave some notes higher or lower than the diatonic one has them, and in a long melody with many φθορές this would add up. So a diatonic φθορά that gives a note its own name, or leads out of a chromatic scale, puts the note at its true diatonic pitch. The enharmonic φθορά on Ζω lowers Ζω and leaves Κε in place. The book does not say this; the engine concludes it, because its μαρτυρίες name the true notes again.
- The Committee's accidentals move one note by 2, 4, 6, 8 or 10 μόρια (§37).
- The γενικὴ ὕφεσις and γενικὴ δίεσις (second §37) are **not implemented**: the book names the notes they act on but not by how much.

## Signs of quality

The book says what each sign asks of the voice (§28-34). The amounts in decibels are the engine's choice, and the app can switch the signs off.

| Sign | The book | The engine | Source |
|---|---|---|---|
| βαρεῖα | the note after it is sung with weight, so that it stands out from its neighbours | that note is 4 dB stronger | §29 |
| ἀντικένωμα | livelier delivery; with an ἁπλῆ, a descending note after it is not separated | 3 dB stronger; the next note is joined in that case | §30 |
| ὁμαλόν | a smooth wave of the voice that touches the note above very quickly | two touches of the note above, 2 μόρια flat as in the book's own analysis, in the last beat of the note | §31 |
| ψηφιστόν | strengthens its note, then falls away gradually; reaches over three or four characters | 4 dB stronger, then 3, 2 and 1 | §32 |
| ἕτερον | joins without a breath, with a wave softer and weaker than the ὁμαλόν | the next note is joined; the wave goes half as far | §33 |
| ἐνδόφωνον | nasal delivery, very rare | not heard; no score uses it | §34 |

The book lists the πεταστή among the signs of quantity only (§17), so it sounds like an ὀλίγον. Melling describes a flutter of the voice on it.

## Ἰσοκράτημα

The Committee's book does not cover it. The engine holds the base of the ἦχος, which Skoulios describes as the basic practice, and moves only where the score says so. Skoulios and Melling also describe moving the ἴσον when the melody settles on another tetrachord or drops below the base.

## Where the sources disagree

| Subject | Committee (used here) | Others |
|---|---|---|
| Diatonic tones | 12 10 8 in 72 | Chrysanthos 12 9 7 in 68; Karas uses fractional values (Skoulios) |
| Soft chromatic | octave of two like tetrachords | built on repeating pentachords (Skoulios) |
| Enharmonic from Γα | 12 12 6 12 12 12 6 | 12 12 6 12 12 6 12 (scale sheet of the Greek Orthodox Archdiocese of America) |
| Λέγετος | diatonic | in practice often sung to a clearly non-diatonic tuning (Melling) |
| Ἕλξεις | fixed steps | continuous, with the scale as resting positions (Skoulios) |
| Tempo names | ranges above | Melling gives different ranges |

## Questions for an experienced ψάλτης

1. Which school should be added after the Committee: Karas, Chrysanthos or another?
2. Α΄ εἱρμολογικός: Γα +8 rising leaves only 4 μόρια to Δι. Is that right at every speed, or too strong in slow melodies?
3. Α΄ στιχηραρικός: the book gives no lowered Ζω. Should Ζω fall there as in the εἱρμολογικός?
4. Δ΄ ἅγια: when the melody stays on Ζω, is Κε raised by 4 in total, or by 4 on top of the usual 2? The wording allows both.
5. Δ΄ λέγετος: do you want the diatonic tuning, or the one heard in most churches today?
6. Which of the *mostly* and *sometimes* rules should always apply?
7. Under a φθορά the ἕλξεις of its own ἦχος apply. Is that right in every case? And does the melody return to the true pitch of its notes with the φθορά that leads out of a chromatic scale?
8. When should the ἴσον leave the base in each ἦχος?
9. How much do the γενικὴ ὕφεσις and γενικὴ δίεσις move their notes?
10. Are the signs of quality too strong, too weak, or right? Should the πεταστή have its flutter?
11. The branches of the ἦχοι take the ἕλξεις of the ἦχος whose scale they use. Is that right for the soft chromatic τροπάρια of Β΄ and Δ΄, for the πρωτόβαρυς and for the τρίφωνος πλ. Δ΄?

## Not covered yet

The flutter of the πεταστή, analyses of slow θέσεις, metre and accent, and sung words are missing.

## Sources

- Committee: [description](https://athosmusiclibrary-studies.blogspot.com/2026/05/1883.html), [scan](https://drive.google.com/file/d/1JGgUnkhfjxcepJFYHyOdgu430wjjnQx1/view)
- M. Skoulios, [Modern Theory and Notation of Byzantine Chanting Tradition](https://ia601809.us.archive.org/18/items/2011_20200816/SKOULIOS-MODERN%20THEORY%20AND%20NOTATION%20OF%20BYZANTINE%20CHANTING%20TRADITION.pdf)
- D. Melling, [Reading Psalmodia](http://www.byzantinechant.org/Resources/ReadingPsalmodia.pdf)
- Neanes, [playback guide](https://neanes.github.io/neanes/guide/playback.html), read for its defaults only. Neanes is GPLv3; none of its code is used here.
