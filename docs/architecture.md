# How the app is built

Three rings. The inner ones know nothing of the outer ones.

1. **The core**, `src/`: notation, theory, pitch and time, practice, the sound itself, and reading a page. Plain functions on plain data, in TypeScript without dependencies. It touches no browser, no phone and no clock, so it runs and is tested anywhere.
2. **The screens**, `web/`: draw what the core says and tell it what the user did.
3. **The shell**, `android/`: what only a phone can give. An iPhone would get its own.

This is ports and adapters: each outer ring reaches the next one through a few functions (`web/playback.ts`, `web/phone.ts`, `web/microphone.ts`, `web/sheets.ts`), and those can be replaced without the rest noticing.

The rules are checked, not only written down. `test/modules.test.ts` lists what each file of `src/` may import and in which layer each file of `web/` stands, `npx tsc -p src` compiles the core without the browser's types, and the store of choices is read-only for everyone but itself.

## Each part, its paradigm and its pattern

| Part | Files | How it is written | Why |
|---|---|---|---|
| Notation | `src/neumes.ts` | Functional: text in, one score out, which nobody changes | Every other source of music, such as a photo, only has to end in the same score |
| Θέσεις | `formulas/`, `src/formulas.ts` | Tables, each row read into an ordinary score | A formula plays, repeats and is explained like any melody, without code of its own |
| Theory | `src/theory.ts`, `src/theories/` | Declarative: tables and rules, one file per school. **Strategy**, chosen by name from a registry | A ψάλτης can check a table against the book. A performance says which school it follows, so the page and the explanations ask the same one |
| Engine | `src/engine.ts` | An **interpreter** in passes: follow the neumes, find the έλξεις, give pitches, work in the signs of quality | Each pass depends only on the one before and can be read against its paragraph of the book |
| Practice | `src/exercises.ts`, `src/turns.ts`, `src/apichima.ts` | Functional: a performance in, another performance out | They combine freely, because each result is again a performance |
| Place in a melody | `src/place.ts` | **One update function**: place and move in, next place out | Every button, tap and key goes the same way, and all of it is tested without a screen |
| Hearing the singer | `src/pitch.ts`, `src/listen.ts` | A **stream** of moments in, verdicts out | Tested with computed voices, without a microphone |
| Sound | `src/synth.ts` and its helpers | **Pipes and filters** on stretches of samples, made one at a time by a generator | A long piece never fills the memory |
| Voices and instruments | `src/instruments.ts` | **Strategy**: each entry names its way of making sound and gives it its numbers | The mixer plays all of them alike. A new one is an entry in the table |
| Reading a page | `src/reader/` | A **pipeline**: picture, lines, signs, neumes, score. `sheet.ts` holds every correction in one update function | A better step replaces the old one alone |
| Workers | `web/worker.ts`, `web/reader-worker.ts` | **Message passing**, numbered requests and replies | Late answers to an ended melody are recognised and dropped |
| Sound output | `web/playback.ts`, `web/audio.ts` | A **port**: start, pause, resume, end, and the beat that is heard | Nothing of the browser shows through, so a native player can take its place |
| Choices | `web/choices.ts` | A **store** with one way to change it, and **observers** per choice | The settings do not know the player, and the player does not know the settings |
| Melodies | `web/scores.ts`, `web/sheets.ts` | A **repository** | Nobody else knows whether a melody came from a file, the engine or a photo |
| Screens | `web/player.ts`, `web/read.ts` | **One-way data flow**: state, then drawing and sound from the state | What is on the screen cannot disagree with what is played |
| Start | `web/main.ts` | **Composition root** | The only file that knows all the others |
| Phone shell | `android/` | Object-oriented: one class for each thing the phone does (assets, sound focus, photos, microphone, updates), joined by the activity | That is how Android itself is built |

Photographed scores belong to the user and outlive the app that wrote them, so they are kept with a version number. Whoever changes their form adds a step to `UPGRADES` in `src/reader/sheet.ts`.

## One source for each fact

Every fact has one home, and whatever else needs it asks there: how far a neume moves in `GROUPS`, the scales, the χρόες and what a school is called in `src/theories/`, the voices in `INSTRUMENTS`, the taps and the slow start of a phrase in `src/turns.ts`, the version of the app in `android/app/build.gradle`. The texts of the app take such numbers and names from there too, so a change is said as it is done.

Some facts must be written twice, because a phone, a style sheet, a website or a page for people cannot ask the program. `test/one-source.test.ts` compares each of these with its home and fails if they differ: the name of the app, the colours and fonts, the files an installed app downloads, the scales in [theory.md](theory.md), and what the website says of the voices, the melodies and the oldest Android. (The colours of the Android shell are compared in `test/accessibility.test.ts`.)

## Left out on purpose

- **A server.** Everything works on the phone, and photos and voice stay there.
- **A framework for the screens, or for dependency injection.** There are two screens; plain functions and one file that connects them do the job.
- **A class for each ἦχος.** The ἦχοι differ in data, not in behaviour.
- **A plug-in system.** A new voice, scale, school or language is an entry in a table; see "Where things go" in the [README](../README.md#where-things-go).

## When to look at it again

- **Before the iPhone app**: a native player behind `web/playback.ts`, if the sound of a web view stutters or stops in the background there.
- **When a second school arrives**: the app needs a choice of school, and the signs of quality may have to move out of the school into a style of singing.
- **When users exchange scores**: the text format then needs its own version number. Today every score file ships with the app that reads it.
