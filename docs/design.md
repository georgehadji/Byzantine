# How it looks, and why

The app should look like the book on the reading stand, not like an app template.

| Choice | Comes from |
|---|---|
| Words and headings in GFS Didot | the Didot of the Greek music books of the 19th century |
| Buttons and help in GFS Neohellenic | the plain Greek book face of the 20th century; its letters are open and stay clear of the Didot. It draws small letters, 39% of its size where Roboto draws 53%, so `size-adjust` in `web/style.css` enlarges it once, and every size in the file means what it says |
| Black ink, and one red (`--red`) for what the ἦχος adds: μαρτυρίες, ἕλξεις, φθορές, the opening letter, and for the place in the melody | the two inks of the manuscripts |
| The sheet from edge to edge, without a frame | the page; the desk around it is grey-green by day and walnut by night |
| The large red letter that opens a hymn | the manuscripts and the printed books. It is the one bold thing on the screen, so everything else stays quiet |

Rules for the words: say what a button does, keep the name of an action through its whole way, tell what to do after an error. The app is told what to do in the singular («Παίξε από εδώ»); the user is spoken to in the plural («Πατήστε ένα νεύμα»).

Movement only answers a touch: a panel rises or follows the finger, a switch slides, a ring turns while the sound is being made. How is in [interaction.md](interaction.md).

The colours are in `web/style.css`; `test/accessibility.test.ts` measures their contrast. The grey-green and the walnut are also in `android/app/src/main/res/values/strings.xml`, for the phone's own bars.
