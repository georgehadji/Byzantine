# Byzantine

A music engine that turns Byzantine neumes into exact pitch and rhythm in the eight ἦχοι, with a simple choir and violin sound. It is the first part of an app that will read and play Byzantine notation.

- [docs/theory.md](docs/theory.md): the theory it follows, with sources, disagreements and open questions
- `src/theory.ts`: scales, ἦχοι, ἕλξεις. `src/neumes.ts`: neumes and rhythm. `src/engine.ts`: pitch and time. `src/synth.ts`: sound

It needs Node 22.18 or newer and has no dependencies.

```
npm test          # checks the engine against docs/theory.md
npm run samples   # writes one choir and one violin WAV per ἦχος to samples/
```

## Android app

`web/` is the player screen; it runs the engine above unchanged. `android/` is a small shell that shows it, with no permissions and no network use. `npm run web` writes the player to `android/app/src/main/assets/www`, and the Android build does this by itself.

GitHub builds the app for every pull request and plays a score in an emulator. Download `byzantine-apk` from the run's page. Each build is signed with a new test key, so remove the old app before installing a newer one. To build it yourself you need Node, JDK 17, Gradle 9.6 or newer and the Android SDK: `gradle -p android assembleDebug`.

## Score format

```
title: Example
mode: 1                 # 1-4, then 5 πλ.Α΄, 6 πλ.Β΄, 7 Βαρύς, 8 πλ.Δ΄
style: heirmologic      # or sticheraric, papadic
tempo: 126              # beats per minute
start: pa               # optional, default is the base of the mode
---
ison+klasma oligon oligon+gorgon oligon [di]
apostrophos apostrophos apostrophos+dipli [pa]
```

- Neume names are listed in `GROUPS` in `src/neumes.ts`. Signs are added with `+`: `klasma`, `apli`, `dipli`, `gorgon`, `digorgon-dot-left`, `argon`, `diesis4`, `yfesi6`, and so on. An accidental or φθορά on a two-note group acts on its last note.
- `[di]` is a μαρτυρία. It ends the phrase, and playback stops with an error if the melody is not on that note. `zo,` is the Ζω below Νη and `ni'` the upper Νη.
- `+@hard:pa` places a φθορά (scale and the name the note takes), `+@zygos`, `+@kliton` and `+@spathi` a χρόα, and `+@home` returns to the ἦχος.
- `rest1` is a silence, `stavros` a breath, and `[ison:di]` moves the drone.

The phrases in `scores/` were written for testing. They are not traditional melodies.
