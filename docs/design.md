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

## The style sheet

`web/style.css` is written by these rules; `test/accessibility.test.ts` holds it to the ones marked *.

- Every rule is in a layer: `reset, base, theme, components, utilities`.* A later layer wins, so nothing needs `!important`* or a longer selector. A choice that must win inside a layer gets new values for the colours it uses, as the chosen button does (`--panel`, `--edge`).
- Each colour is named once, in `theme`, as `light-dark(day, night)` in `oklch()`.* The phone or the settings choose the side through `color-scheme`. More contrast is a second set, for both sides. The test measures the contrast of all four, and that the phone's own bars (`android/app/src/main/res`) have the colour of the page.*
- A size that has a meaning has a name too (`--touch`, `--text`, `--small`, `--sheet`). Sizes of text are in `px`, because Android enlarges those by the size chosen in the phone.
- What is read in a panel has one size, `--text`: names, help and section headings differ by weight and colour, not by size. `--small` is only for the second line in a list, the name and content of a field, and what stands around the neumes.
- Parts of a component are nested in it, two or three levels deep. Sides are named by the direction of the text (`inline-start`), except in drawings.
- A panel and the reading screen are containers: what is in them asks for their width. The player asks for the screen's.
- A state that the page already shows is read with `:has()`, not kept again in a class. Classes stay for what only the program knows: `playing`, `yours`, `long`, `pressed`, `large-text`.

**Browsers.** Android's WebView renews itself through the Play Store, so the target is what every browser has had for two and a half years (Baseline Widely available). The newest such feature in use is `light-dark()`: Chrome and WebView 123, Safari 17.5. The emulator that tests each version has 133. What is younger or not everywhere only adds something: `overscroll-behavior`, `accent-color`, `scrollbar-width`, `user-select` (with Safari's prefix) and `popover`, which `web/slide.ts` does without if it is missing.

**Left out on purpose.** `font-display: swap` (until the font of the neumes is there, the letters under them would be wrong signs), `text-wrap: pretty` (it moves the ends of lines; not in Firefox), `text-box`, `@starting-style`, `closedby` and anchors (young, and the panels follow the finger by springs, which no style sheet can do).

## The website

The site in `site/` uses the same two typefaces, inks and grey-green. Its brown is the cover of the book. The values have names at the top of `site/style.css`:

- **Space:** `--s1` to `--s9` (4, 8, 12, 16, 24, 32, 48, 72, 112 px). Every space between things is one of these.
- **Text:** `--text` and `--small` are the app's 18 and 16 px, in `rem` so that they follow the browser's setting; `--head` is for small headings and `--measure` for the longest line.
- **Edges:** `--edge` on phones, `--wide` as the outer edge on wide screens.
- **Weight:** the name of the app is the largest thing and is written large once. All sections have headings of one size. What the app cannot do yet stands on the grey-green, as easy to find as the rest and no louder than the download.
- **Signs:** a triangle means only "play". What opens has the app's chevron.

Its style sheet is built like the app's: the same layers and browsers, each colour named once with both its sides, the parts of a component nested in it, sides named by the direction of the text. Its colours stay in hex, because the share pictures and the `theme-color` of the pages have the same values. Nothing hides what runs off the side of the screen: at twice the text size a long word breaks instead.
