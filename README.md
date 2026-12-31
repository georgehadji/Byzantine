# Terirem (Τεριρέμ)

Made by [POLYTONIK](https://polytonik.co/).

The name is what chanters sing where a melody has no words. Only what people see bears it: the repository, the package `io.github.georgehadji.byzantine`, the file `byzantine.apk`, the signing key and the app's database keep their names, or installed copies could not be updated and would lose their scores.

A music engine that turns Byzantine neumes into exact pitch and rhythm in the eight ἦχοι, sung by a choir, a man or a woman, or played by a violin or a κανονάκι. It also reads printed Byzantine notation from a photo. It is the core of an app that reads and plays it.

- [docs/theory.md](docs/theory.md): the theory it follows, with sources, disagreements and open questions
- [docs/hymns.md](docs/hymns.md): the traditional melodies, their source and the doubtful readings
- [docs/formulas.md](docs/formulas.md): the θέσεις of each ἦχος, their source and how they were chosen
- [docs/apichimata.md](docs/apichimata.md): the small and large ἀπηχήματα, their source and which one comes before which hymn
- [docs/reader.md](docs/reader.md): how photos of printed scores are read, how well, and what the reader learned from
- [docs/voices.md](docs/voices.md): how the voices and the κανονάκι are made
- [Where things go](#where-things-go): the parts, and how to add to them
- [docs/architecture.md](docs/architecture.md): how the parts are built and why, and what was left out on purpose

It needs Node 22.18 or newer and has no dependencies.

```
npm test          # checks the engine against docs/theory.md
npm run samples   # writes one choir and one violin WAV per ἦχος to samples/
```

## Where things go

```
scores/          the melodies, as text
formulas/        the θέσεις of each ἦχος, one table per ἦχος and kind of melody; see docs/formulas.md
src/label.ts     the languages of the app
src/notes.ts     note names and units
src/neumes.ts    reads a score; knows nothing about intervals
src/formulas.ts  the θέσεις: reads the tables in formulas/
src/theory.ts    what a school of theory must provide
src/theories/    one file per school, only data and rules
src/engine.ts    score + school = exact pitch and time
src/exercises.ts practice of every scale, by step and by leaps, and of every χρόα, made from the school's data
src/page.ts      what stands on the page: neumes, words, μαρτυρίες, signs of έλξεις; not how they look
src/turns.ts     practice: repeats a phrase, or leaves room for the singer to answer it
src/place.ts     where the user is in a melody, and every way to get somewhere
src/pitch.ts     the pitch of a voice in a stretch of sound
src/listen.ts    compares what the singer sings with what is written
src/apichima.ts  the ἀπήχημα: which one a hymn takes, on what pitch, and how it leads into the melody
src/synth.ts     pitch and time = sound, in stretches of two seconds
src/instruments.ts   every voice and instrument, by its numbers
src/singer.ts    human voices, computed; see docs/voices.md
src/plucked.ts, src/bowed.ts   plucked and bowed strings, computed
src/knocks.ts    the tapped beat
src/room.ts      the echo of a church
src/sound.ts     what the makers of sound share
src/search.ts    finds a melody however its name is written
src/motion.ts    how a thing moves after a finger lets it go
src/reader/      a picture of a printed page = neumes; see docs/reader.md
web/             the app's screens, for any phone
web/main.ts      builds the parts of the app and connects them
web/player.ts    the player screen: what is open, where the melody is, and the controls
web/neume-view.ts, web/chart-view.ts   the two ways to see a melody
web/scores.ts, web/sheets.ts           every melody that can be opened, and where photographed ones are kept
web/library.ts   the panel to choose a melody from: by ἦχος and kind, by search, or from the user's own
web/formula-page.ts                     the page of the θέσεις: by ἦχος and kind of melody
web/rows.ts, web/about.ts               a row that opens a melody, and what the app knows about it
web/settings.ts, web/choices.ts        what the user can set, and where it is kept
web/words.ts, web/words/               everything the app says, one file per language
web/updates.ts   looks for a newer version of the app
web/playback.ts  plays, pauses and ends one sound; knows nothing of the page
web/microphone.ts  hears the singer; the sound is measured and not kept
web/panel.ts, web/slide.ts              the panels, and how they come, go and follow the finger
web/gestures.ts, web/press.ts, web/glide.ts   what fingers do, how a press shows, and movement by springs
web/sign-panel.ts, web/explain.ts      what a neume means, in plain words
web/phone.ts     what the app asks of the phone: keep the screen on, pause for a call
web/read.ts, web/photo.ts              the screen that reads a photo and lets the user correct it
web/ez.ts        draws the page with the EZ neume fonts in web/fonts/
android/         a shell that shows the player
tools/           commands for the computer, such as the WAV samples, the choice of the θέσεις and the training of the reader
site/            the website, https://polytonik.co/terirem/; the live copy is public/terirem/ in the Polytonik repository, and its `.htaccess` has the security headers; `vercel.json` repeats them for the copy on Vercel
```

`src/` uses nothing from Node, Android or the browser. `test/modules.test.ts` fails if a part, there or in `web/`, imports something it should not.

| To add | Do this | Nothing else changes |
|---|---|---|
| A melody | Put a file in `scores/`; `source:` and `doubt:` lines tell the user where it was read and what is uncertain, with a `doubt-en:` after each `doubt:` | The app lists it under its ἦχος and `genre:` |
| A branch of an ἦχος | Add it to `branches` in the file of the school, with a label and a mode for each style; a score names it with `branch:` | The Θέσεις page lists its table by that label |
| A θέση | Add a row to its table in `formulas/`: `number \| times pieces \| from \| neumes \| syllables`, with a number no other row has | The page of the θέσεις lists it by the note it ends on |
| An ἀπήχημα | The same as for a melody, with `apichima: small` or `large`, and `before:` with the hymns it comes before | It is listed under its ἦχος and offered before those hymns |
| A scale or χρόα | Add it to its school in `src/theories/` | The app offers it for practice |
| A way to practise the scales | Add an entry to `DRILLS` in `src/exercises.ts` | The app offers it for every scale |
| A voice or instrument | Add an entry to `INSTRUMENTS` in `src/instruments.ts` | The app shows a button for it |
| A language | Add it to `src/label.ts` and write `web/words/<language>.ts`; `npx tsc` lists every label that still lacks it. The `doubt-en:` and `title-en:` lines of the scores are read in `src/neumes.ts` | The settings page offers it |
| A school of theory | Write `src/theories/<name>.ts` like `committee.ts` and list it in `index.ts`; its `label` and `about` are what the app says of it | `perform(score, { theory })` can use it; the app needs a way to choose once there are two |
| Another neume font | Write a file like `web/ez.ts` for it and import it in `web/draw.ts` | |
| A sign the photo reader should know | See the end of [docs/reader.md](docs/reader.md) | Its name goes in `SIGNS` in `src/reader/sheet.ts` and in the word lists in `web/words/` |
| An iPhone app | Run `node web/build.ts <folder>` and show that folder in a web view | |

## Android app

`web/` is the player screen; it runs the engine above unchanged. `android/` is a small shell that shows it. The page can load nothing from outside, photos come through the phone's camera app or gallery, and the microphone is open only while the user has asked the app to listen; the network serves only the app's own updates. The Android build copies the player in by itself. To see it in a browser, run `npm run web` and serve the `dist` folder.

GitHub builds the app for every pull request and plays a score in an emulator. Download `byzantine-apk` from the run's page. To build it yourself you need Node, JDK 17, Gradle 9.6 or newer and the Android SDK: `gradle -p android assembleDebug`.

What it does for people who use a screen reader, a keyboard, large text or strong contrast is in [docs/accessibility.md](docs/accessibility.md). Why it looks as it does is in [docs/design.md](docs/design.md), and how it answers the hand in [docs/interaction.md](docs/interaction.md).

### Listening to the singer

With «Άκου τη φωνή μου» on, the app follows the voice through each «Απάντηση» and marks every note: reached, near or missed, with an arrow for the way to go. The octave does not matter. The beginning and the end of a note are left out, because the voice is still on its way. How near is near enough stands at the top of `src/listen.ts`; the limits were set with computed voices, not with real singers.

The phone's echo cancelling is off, because it bends held notes. So without headphones the microphone also hears the ἴσον.

### Updates

Every merge to `main` becomes a [release](https://github.com/georgehadji/Byzantine/releases) with `byzantine.apk` and `version.json`. The installed app asks for the latest one once a day, or from its settings page, downloads it when the user says so, and hands it to Android to install. Scores and settings stay.

Android puts one version over another only if both are signed with the same key. That key is the repository secret `SIGNING_KEY`: a PKCS12 file with the alias and password `byzantine`, in base64. It must never change or be lost, or installed apps can no longer be updated. Without the secret a build is signed with a passing test key and is not released.

## Score format

```
title: Example
mode: 1                 # 1-4, then 5 πλ.Α΄, 6 πλ.Β΄, 7 Βαρύς, 8 πλ.Δ΄
style: heirmologic      # or sticheraric, papadic
genre: troparia         # the heading it is listed under: psalms, stichera, troparia, katavasies, doxologies, liturgy
tempo: 126              # beats per minute
start: pa               # optional, default is the base of the mode
title-en: Example       # optional, for a title that is not the first words of a hymn
apichima: small         # only for an ἀπήχημα; small or large
before: 1, 2 heirmologic as written    # the ἦχοι and styles it comes before; see docs/apichimata.md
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
- `rest1` is a silence, `stavros` a breath, `[ison:di]` moves the drone, and `[ison:melody]` lets it sing along.
- `[verse:pa]` begins a verse on that note, back in the scale of the ἦχος, wherever the one before it ended.

`scores/mode1.txt` to `mode8.txt` are practice phrases written for this project. All other files are traditional melodies; [docs/hymns.md](docs/hymns.md) says where they come from and which readings are doubtful.

## Neume fonts

The neumes are drawn with the EZ fonts of St. Anthony's Greek Orthodox Monastery, Arizona. [web/fonts/README.md](web/fonts/README.md) says where they come from and what is known about their terms.
