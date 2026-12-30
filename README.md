# Byzantine

A music engine that turns Byzantine neumes into exact pitch and rhythm in the eight ἦχοι, sung by a simple choir, a man or a woman, or played by a violin. It also reads printed Byzantine notation from a photo. It is the core of an app that reads and plays it.

- [docs/theory.md](docs/theory.md): the theory it follows, with sources, disagreements and open questions
- [docs/hymns.md](docs/hymns.md): the traditional melodies, their source and the doubtful readings
- [docs/reader.md](docs/reader.md): how photos of printed scores are read, how well, and what the reader learned from
- [docs/voice.md](docs/voice.md): how the man's voice is made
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
src/exercises.ts practice of every scale, by step and by leaps, and of every χρόα, made from the school's data
src/page.ts      what stands on the page: neumes, words, μαρτυρίες; not how they look
src/turns.ts     practice: repeats a phrase, or leaves room for the singer to answer it
src/synth.ts     pitch and time = sound, in stretches of two seconds
src/singer.ts    one human voice, computed; see docs/voice.md
src/room.ts      the echo of a church
src/sound.ts     what the makers of sound share
src/reader/      a picture of a printed page = neumes; see docs/reader.md
web/             the app's screens, for any phone
web/player.ts    the player screen: what is open, where the melody is, and the controls
web/neume-view.ts, web/chart-view.ts   the two ways to see a melody
web/library.ts   everything that can be opened, and the panel to choose from
web/settings.ts, web/choices.ts        what the user can set, and where it is kept
web/playback.ts  plays, pauses and ends one sound; knows nothing of the page
web/explain.ts   what a neume means, in plain words
web/phone.ts     what the app asks of the phone: keep the screen on, pause for a call
web/read.ts      the screen that reads a photo and lets the user correct it
web/ez.ts        draws the page with the EZ neume fonts in web/fonts/
android/         a shell that shows the player
tools/           commands for the computer, such as the WAV samples and the training of the reader
```

`src/` uses nothing from Node, Android or the browser. `test/modules.test.ts` fails if a part imports something it should not.

| To add | Do this | Nothing else changes |
|---|---|---|
| A melody | Put a file in `scores/`; `source:` and `doubt:` lines tell the user where it was read and what is uncertain | The app lists it under its ἦχος |
| A scale or χρόα | Add it to its school in `src/theories/` | The app offers it for practice |
| A way to practise the scales | Add an entry to `DRILLS` in `src/exercises.ts` | The app offers it for every scale |
| A voice or instrument | Add an entry to `INSTRUMENTS` in `src/synth.ts` | The app shows a button for it |
| A school of theory | Write `src/theories/<name>.ts` like `committee.ts` and list it in `index.ts` | `perform(score, { theory })` can use it; the app needs a way to choose once there are two |
| Another neume font | Write a file like `web/ez.ts` for it and import it in `web/draw.ts` | |
| A sign the photo reader should know | See the end of [docs/reader.md](docs/reader.md) | Its name goes in `SIGNS` in `web/read.ts` and in `web/names.ts` |
| An iPhone app | Run `node web/build.ts <folder>` and show that folder in a web view | |

## Android app

`web/` is the player screen; it runs the engine above unchanged. `android/` is a small shell that shows it, with no permissions and no network use. Photos come through the phone's camera app or gallery. The Android build copies the player in by itself. To see it in a browser, run `npm run web` and serve the `dist` folder.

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
> Κύ- ρι- ε _
apostrophos apostrophos apostrophos+dipli [pa]
> ἐ- λέη- σον
```

- Neume names are listed in `GROUPS` in `src/neumes.ts`. Signs are added with `+`: `klasma`, `apli`, `dipli`, `gorgon`, `digorgon-dot-left`, `argon`, `diesis4`, `yfesi6`, and so on. An accidental or φθορά on a two-note group acts on its last note.
- A line that starts with `>` holds the words of the neumes above it, one syllable for each group of neumes. `-` means the word goes on, `_` that the syllable before is held. A score has words for all its neumes or for none, and playback stops with an error if the numbers differ.
- `[di]` is a μαρτυρία. It ends the phrase, and playback stops with an error if the melody is not on that note. Under a φθορά it may give the φθορά's name for the note or the note's own. `zo,` is the Ζω below Νη and `ni'` the upper Νη. `[=di]` moves the melody to that note instead of checking it; the photo reader writes it where it misread something before.
- `+@hard:pa` places a φθορά (scale and the name the note takes), `+@zygos`, `+@kliton` and `+@spathi` a χρόα, and `+@home` returns to the ἦχος.
- `rest1` is a silence, `stavros` a breath, and `[ison:di]` moves the drone.

`scores/mode1.txt` to `mode8.txt` are practice phrases written for this project. All other files are traditional melodies; [docs/hymns.md](docs/hymns.md) says where they come from and which readings are doubtful.

## Neume fonts

The neumes are drawn with the EZ fonts of St. Anthony's Greek Orthodox Monastery, Arizona. [web/fonts/README.md](web/fonts/README.md) says where they come from and what is known about their terms.
