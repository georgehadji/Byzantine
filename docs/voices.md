# The voices and the κανονάκι

All sound is computed, not recorded. No voice imitates a particular singer, and no recording was used to make or to tune anything. The methods are in `src/singer.ts` and `src/plucked.ts`, and the numbers that make each voice and instrument are in `src/instruments.ts`.

## The man

`MAN` in `src/instruments.ts`.

| Part | What it does | Where it comes from |
|---|---|---|
| Vocal folds | One pulse of air for each cycle, soft or bright. A note begins softer than it goes on, and a stronger note is brighter | The Liljencrants-Fant model, with Fant's single `Rd` number for softness |
| Breath | A quiet hiss while the folds are open | Our choice |
| Throat and mouth | Nine resonances one after another. The two lowest make the vowel «α» and rise with the note; from about 220 Hz up the lowest one leans towards the second harmonic | The figures for the first six of the ten chanters in Chrysochoidis, Kouroupetroglou, Delviniotis and Theodoridis, [Formant tuning in Byzantine chant](https://speech.di.uoa.gr/sppages/spppdf/SMC2013_Proceedings_formant%20tuning.pdf) (2013), read off by eye and averaged. At least six of the ten tuned the first resonance to that harmonic above the middle C |
| Ring | Resonances three to five stand close together | Known of trained voices in general; the exact places are our choice |
| From note to note | A quick curved slide that starts 30 ms early, so the voice arrives on time | The kind of curve is from Saitou, Goto, Unoki and Akagi, [Speech-to-singing synthesis](https://staff.aist.go.jp/m.goto/PAPER/WASPAA2007saitou.pdf) (2007). Ours is damped more, because their voice shoots past the note |
| Unrest | Small uneven movements of pitch, strength and mouth. Vibrato only on long notes, 18 cents | Our choice |
| Church | An echo that loses its high notes first | Our choice |

## Athos

`ATHOS`, by the same method: an old monk with a deep voice. He is nobody in particular, and nothing about him was taken or measured from a recording of a singer. The numbers are our choice: a throat 13% longer than the man's, softer folds, more breath, cycles that differ more from each other, slower steps between notes and a slower, wider vibrato (24 cents). An old voice in general is less even; his is kept far steadier than a failing one, because the notes must stay exact.

He sings in a church of his own, `STONE`, whose echo lasts 3.2 seconds. In a test by [Kouroupetroglou and others](https://speech.di.uoa.gr/sppages/spppdf/Kouroupetroglou%20et%20al%20-%20Optimal%20Acoustic%20Reverberation%20Evaluation%20of%20Byzantine%20Chants%20in%20Churches.pdf) (2014) listeners liked Byzantine chant best with 4 seconds of echo, then with 2.5, and least with 6. We stay between the first two, so that quick notes do not run together.

He sings at the pitch that is set, like the man. A lower Νη in the settings makes him deeper still.

## The woman

`WOMAN`, by the same method, an octave above the men. Her two lowest resonances start from the averages for altos on the vowel of "hard" (830 and 1160 Hz) in Smith and Wolfe's group, [SATB.pdf](https://www.phys.unsw.edu.au/jw/reprints/SATB.pdf). From about 340 Hz up the lowest one leans towards the second harmonic, as in their study of [Bulgarian women's singing](https://www.phys.unsw.edu.au/jw/reprints/bulgariansinging.pdf). The ring is weaker than the man's, and the voice softer.

## The choir

Six men, each with a throat of another length, another softness and another vibrato. Each is up to 6 cents off the note, and together they balance out. They begin each note up to 14 thousandths of a second early or late. The amounts are our choice. Listeners in Ternström's tests liked no spread best and still accepted 14 cents (cited in [this study](https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1220904)).

## The κανονάκι

A loop for each string, in which the pluck runs round and dies away (the Karplus-Strong method). Each note has three strings, as on the real instrument. The skin and the box under the bridge strengthen four bands. It plays an octave above the men, with the men's octave softly below each new note. A long note is plucked again on every beat, and a wave of the voice becomes quick plucks of the note above. How it rings and how it is played are our choice.

## The ἴσον and the church

Three men on «ου» hold the ἴσον behind every voice and instrument, and all but Athos sound in the same church. The sound of the violin itself is a simpler method and has not changed.

## What stays exact

Every note keeps the pitch the engine gives. All movements swing evenly around it. `test/synth.test.ts` measures this on the finished sound, for every voice and instrument and for the ἴσον.

## To try another voice

Change the numbers of a singer, or add one with other numbers and name it in `INSTRUMENTS`; the app then shows a button for it. Lower formants sound darker, and a smaller `softness` sounds brighter and stronger.

Nobody can judge by measurement whether this sounds like a chanter or a κανονάκι. That needs an ear.
