# Byzantine

A music engine that turns Byzantine neumes into exact pitch and rhythm in the eight ἦχοι, with a simple choir and violin sound. It is the first part of an app that will read and play Byzantine notation.

- [docs/theory.md](docs/theory.md): the theory it follows, with sources, disagreements and open questions
- [docs/hymns.md](docs/hymns.md): the traditional melodies, their source and the doubtful readings
- [Where things go](#where-things-go): the parts, and how to add to them

It needs Node 22.18 or newer and has no dependencies.

```
npm test          # checks the engine against docs/theory.md
npm run samples   # writes one choir and one violin WAV per ἦχος to samples/
```

## Where things go

```
scores/          the melodies, as text
src/notes.ts     note names and units
src/neumes.ts    reads a score; knows nothing about intervals
src/theory.ts    what a school of theory must provide
src/theories/    one file per school, only data and rules
src/engine.ts    score + school = exact pitch and time
src/exercises.ts practice of every scale and χρόα, made from the school's data
src/synth.ts     pitch and time = sound, in stretches of two seconds
web/             the player screen, for any phone
android/         a shell that shows the player
tools/           commands for the computer, such as the WAV samples
```

`src/` uses nothing from Node, Android or the browser. `test/modules.test.ts` fails if a part imports something it should not.

| To add | Do this | Nothing else changes |
|---|---|---|
| A melody | Put a file in `scores/` | The app lists it under its ἦχος |
| A scale or χρόα | Add it to its school in `src/theories/` | The app offers it for practice |
| An instrument | Add an entry to `INSTRUMENTS` in `src/synth.ts` | The app shows a button for it |
| A school of theory | Write `src/theories/<name>.ts` like `committee.ts` and list it in `index.ts` | `perform(score, { theory })` can use it; the app needs a way to choose once there are two |
| An iPhone app | Run `node web/build.ts <folder>` and show that folder in a web view | |

## Android app

`web/` is the player screen; it runs the engine above unchanged. `android/` is a small shell that shows it, with no permissions and no network use. The Android build copies the player in by itself. To see it in a browser, run `npm run web` and serve the `dist` folder.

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

`scores/mode1.txt` to `mode8.txt` are practice phrases written for this project. The `-apolytikion` files are traditional melodies; [docs/hymns.md](docs/hymns.md) says where they come from and which readings are doubtful.
