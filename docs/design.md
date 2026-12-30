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

## The website

The site in `site/` uses the same two typefaces, inks and grey-green. Its brown is the cover of the book. The values have names at the top of `site/style.css`:

- **Space:** `--s1` to `--s9` (4, 8, 12, 16, 24, 32, 48, 72, 112 px). Every space between things is one of these.
- **Text:** `--text` and `--small` are the app's 18 and 16 px, in `rem` so that they follow the browser's setting; `--head` is for small headings and `--measure` for the longest line.
- **Edges:** `--edge` on phones, `--wide` as the outer edge on wide screens.
- **Weight:** the name of the app is the largest thing and is written large once. All sections have headings of one size. What the app cannot do yet stands on the grey-green, as easy to find as the rest and no louder than the download.
- **Signs:** a triangle means only "play". What opens has the app's chevron.
