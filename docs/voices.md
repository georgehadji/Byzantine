# The voices and the κανονάκι

All sound is computed, not recorded. Only the man follows a real voice, that of a chanter who gave it for this app. No other voice imitates a particular singer, and no recording was used to make or to tune them. The methods are in `src/singer.ts` and `src/plucked.ts`, and the numbers that make each voice and instrument are in `src/instruments.ts`.

## Athos

`ATHOS` in `src/instruments.ts`. The name is for the character of the voice: he is nobody in particular.

| Part | What it does | Where it comes from |
|---|---|---|
| Vocal folds | One pulse of air for each cycle, soft or bright. A note begins softer than it goes on, and a stronger note is brighter | The Liljencrants-Fant model, with Fant's single `Rd` number for softness |
| Breath | A quiet hiss while the folds are open | Our choice |
| Throat and mouth | Nine resonances one after another. The two lowest make the vowel «α» and rise with the note; from about 220 Hz up the lowest one leans towards the second harmonic | The figures for the first six of the ten chanters in Chrysochoidis, Kouroupetroglou, Delviniotis and Theodoridis, [Formant tuning in Byzantine chant](https://speech.di.uoa.gr/sppages/spppdf/SMC2013_Proceedings_formant%20tuning.pdf) (2013), read off by eye and averaged. At least six of the ten tuned the first resonance to that harmonic above the middle C |
| Ring | Resonances three to five stand close together | Known of trained voices in general; the exact places are our choice |
| From note to note | A quick curved slide that starts 30 ms early, so the voice arrives on time | The kind of curve is from Saitou, Goto, Unoki and Akagi, [Speech-to-singing synthesis](https://staff.aist.go.jp/m.goto/PAPER/WASPAA2007saitou.pdf) (2007). Ours is damped more, because their voice shoots past the note |
| Unrest | Small uneven movements of pitch, strength and mouth. Vibrato only on long notes, 18 cents | Our choice |
| Church | An echo that loses its high notes first | Our choice |

## The man

`MAN`, by the same method, with numbers measured from 35 seconds of chant that a chanter recorded for this app. The recording itself is neither in the app nor in this repository.

- **Resonances, softness and breath:** fitted to the strength of the harmonics in four held «α», on notes from 239 to 282 Hz. Up to 4 kHz the finished sound keeps within about 4 dB of them in each band. Above 5 kHz it is much weaker than the recording.
- **Vibrato:** 5.6 swings a second, 34 cents, from the longest held notes.
- **From note to note:** about a quarter quicker than Athos, from the steepness of 70 steps.

Lower notes than those are our guess, because the recording has no held «α» there.

## Petros

`PETROS`, by the same method: a younger, brighter lead chanter, and also nobody in particular. His throat is a tenth shorter than that of Athos, his ring is stronger, his folds close more sharply, he has less breath, and he moves from note to note about a quarter quicker. All of this is our choice, made so that the two are easy to tell apart.

## The woman

`WOMAN`, by the same method, an octave above the men. Her two lowest resonances start from the averages for altos on the vowel of "hard" (830 and 1160 Hz) in Smith and Wolfe's group, [SATB.pdf](https://www.phys.unsw.edu.au/jw/reprints/SATB.pdf). From about 340 Hz up the lowest one leans towards the second harmonic, as in their study of [Bulgarian women's singing](https://www.phys.unsw.edu.au/jw/reprints/bulgariansinging.pdf). The ring is weaker than that of Athos, and the voice softer.

## The choir

Six men, each with a throat of another length, another softness and another vibrato. Each is up to 6 cents off the note, and together they balance out. They begin each note up to 14 thousandths of a second early or late. The amounts are our choice. Listeners in Ternström's tests liked no spread best and still accepted 14 cents (cited in [this study](https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1220904)).

## The κανονάκι

A loop for each string, in which the pluck runs round and dies away (the Karplus-Strong method). Each note has three strings, as on the real instrument. The skin and the box under the bridge strengthen four bands. It plays an octave above the men, with the men's octave softly below each new note. A long note is plucked again on every beat, and a wave of the voice becomes quick plucks of the note above. How it rings and how it is played are our choice.

## The ἴσον and the church

Three men on «ου» hold the ἴσον behind every voice and instrument, and all sound in the same church. The sound of the violin itself is a simpler method and has not changed.

## What stays exact

Every note keeps the pitch the engine gives. All movements swing evenly around it. `test/synth.test.ts` measures this on the finished sound, for every voice and instrument and for the ἴσον.

## To try another voice

Change the numbers of a singer, or add one with other numbers and name it in `INSTRUMENTS`; the app then shows a button for it. Lower formants sound darker, and a smaller `softness` sounds brighter and stronger.

Nobody can judge by measurement whether this sounds like a chanter or a κανονάκι. That needs an ear.
