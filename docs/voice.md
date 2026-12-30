# The man's voice

«Άνδρας» is computed, not recorded. It imitates no particular singer, and no recording was used to make or to tune it. `src/singer.ts` holds the method, and `MAN` in `src/synth.ts` holds the numbers that make this voice.

## How it is made

| Part | What it does | Where it comes from |
|---|---|---|
| Vocal folds | One pulse of air for each cycle, soft or bright. A note begins softer than it goes on, and a stronger note is brighter | The Liljencrants-Fant model, with Fant's single `Rd` number for softness |
| Breath | A quiet hiss while the folds are open | Our choice |
| Throat and mouth | Nine resonances one after another. The two lowest make the vowel «α» and rise with the note; from about 220 Hz up the lowest one leans towards the second harmonic | The figures for the first six of the ten chanters in Chrysochoidis, Kouroupetroglou, Delviniotis and Theodoridis, [Formant tuning in Byzantine chant](https://speech.di.uoa.gr/sppages/spppdf/SMC2013_Proceedings_formant%20tuning.pdf) (2013), read off by eye and averaged. At least six of the ten tuned the first resonance to that harmonic above the middle C |
| Ring | Resonances three to five stand close together | Known of trained voices in general; the exact places are our choice |
| From note to note | A quick curved slide that starts 30 ms early, so the voice arrives on time | The kind of curve is from Saitou, Goto, Unoki and Akagi, [Speech-to-singing synthesis](https://staff.aist.go.jp/m.goto/PAPER/WASPAA2007saitou.pdf) (2007). Ours is damped more, because their voice shoots past the note |
| Unrest | Small uneven movements of pitch, strength and mouth. Vibrato only on long notes, 18 cents | Our choice |
| Church | An echo that loses its high notes first | Our choice |

The ἴσον behind this voice is three men of the same kind on «ου». The choir, the woman and the violin are made as before.

## What stays exact

Every note keeps the pitch the engine gives. All movements swing evenly around it. `test/synth.test.ts` measures this on the finished sound, for the melody and the ἴσον.

## To try another voice

Change the numbers of `MAN`, or add a singer with other numbers next to it and name it in `INSTRUMENTS`; the app then shows a button for it. Lower formants sound darker, and a smaller `softness` sounds brighter and stronger.

Nobody can judge by measurement whether this sounds like a chanter. That needs an ear.
