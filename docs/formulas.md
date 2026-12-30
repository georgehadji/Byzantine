# The θέσεις

A θέση is a short melodic formula. Traditional hymns are made of them, and each ἦχος has its own. The app lists the ones that are used most under each ἦχος, for hymns of the heirmologic and of the sticheraric kind. They open and play like any melody.

## Source

- The formulas: *Byzantine Music Formulae*, St. Anthony's Greek Orthodox Monastery, Arizona, version 2.0, © 2010, from the monastery's [page of formulas](https://stanthonysmonastery.org/pages/byzantine-music-formulae). The monastery collected more than 10,000 of them from the traditional books.
- The counts: the monastery's own scores in Byzantine notation of Vespers, Orthros and the Menaion, from the same site. Their words are English, set to the traditional formulas.

**Rights.** The site states no terms for using the formulas elsewhere. Only 128 of them are here, with their source. Ask the monastery before the app goes to a store, together with the question about its fonts.

## How they were chosen

`tools/formulas/pick.py` does all of it, and its first lines say how to run it again.

1. The lists are typed in the EZ fonts. `tools/formulas/ez.py` turns the keys into the neume names of `scores/`. A formula is used only if its neumes lead from its first μαρτυρία to its last.
2. The scores are read the same way and cut at every μαρτυρία: 9,699 of 10,204 phrases lead where their μαρτυρία says. The others are not counted.
3. A formula counts where it ends a phrase, at a μαρτυρία or on a note of two beats or more. Two spellings of one melody are the same formula. Where several formulas end at one place, the longest counts.
4. For each ἦχος and kind the eight most frequent are taken. They have five notes or more and stand in at least two scores, and none is the end of another.

The ἦχος of a score is the one in its heading or file number. Its kind is measured: more than 10.5% of its notes under a γοργόν or its like is sticheraric. The scores of Vespers and Orthros, whose kind is known, part at that share, with a few exceptions.

## What to keep in mind

- Eight for each is our choice. A larger number is one constant in the tool.
- The sticheraric counts are small, from 2 to 9, because only 8 to 14 scores of each ἦχος are of that kind. Those lists say what is common, not in which exact order.
- Ἦχος Δ΄ has by far the most scores, 257, because so many feasts have their ἀπολυτίκιον in it.
- Left out: formulas with a φθορά, and the monastery's separate lists for special kinds, such as Λέγετος, Νενανῶ, or the ἀπολυτίκια of some ἦχοι.
- The syllables follow the pattern that the monastery prints under each formula: «τά» for a stressed syllable, «τα» for the others and for those where the stress is free.
- The speed is ours: 168 beats a minute for heirmologic and 100 for sticheraric, as in our hymns.

## Checks

`test/formulas.test.ts` plays every formula with the engine, which stops if the neumes do not lead to the μαρτυρία. No ψάλτης has judged the choice yet.
