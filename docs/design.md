# How it looks, and why

The app should look like the book on the reading stand, not like an app template.

| Choice | Comes from |
|---|---|
| Words and headings in GFS Didot | the Didot of the Greek music books of the 19th century |
| Buttons and help in Noto Sans | George's wish for a plain sans serif, after GFS Neohellenic. It has every old accent (Commissioner has not), the clear Greek letters of a face drawn for Greek, and letters as large as Roboto's |
| Black ink, and one red (`--red`) for what the ἦχος adds: μαρτυρίες, ἕλξεις, φθορές, the opening letter, and for the place in the melody | the two inks of the manuscripts |
| The sheet from edge to edge, without a frame | the page; the desk around it is grey-green by day and walnut by night |
| The large red letter that opens a hymn | the manuscripts and the printed books. It is the one bold thing on the screen, so everything else stays quiet |

Rules for the words: say what a button does, keep the name of an action through its whole way, tell what to do after an error. The app is told what to do in the singular («Παίξε από εδώ»); the user is spoken to in the plural («Πατήστε ένα νεύμα»).

Movement only answers a touch: a panel rises or follows the finger, a switch slides, a ring turns while the sound is being made. How is in [interaction.md](interaction.md).

The colours are in `web/style.css`; `test/accessibility.test.ts` measures their contrast. The grey-green and the walnut are also in `android/app/src/main/res/values/strings.xml`, for the phone's own bars.
