# Reading printed scores

The app reads the neumes from a photo of a printed page. Everything happens on the phone: no picture leaves it, there is no server and no cost. It reads **printed** scores only, not handwritten ones, and it reads the neumes, φθορές, μαρτυρίες and signs, **not the words**. The printed line stays on the screen above what was read, so the words can be followed there.

## How it works

Each step is one file in `src/reader/`, and none of them knows about phones or browsers.

| Step | File | What it does |
|---|---|---|
| 1. Ink | `image.ts` | Tells ink from paper beside each point, so shadows and yellow paper do not matter (Sauvola and Pietikäinen, 2000), and joins touching ink into shapes |
| 2. Lines | `lines.ts` | Finds the long flat strokes, which only neumes have: ὀλίγα, ἴσα, πεταστές. They give the tilt, the size and the curve of every line, also where the page curls. Each line is then drawn straight and at one size. A page photographed on its side or upside down is turned first |
| 3. Signs | `network.ts`, `weights.ts`, `signs.ts` | A small neural network (39,000 numbers, 61 KB) says for 62 signs where each stands and how sure that is |
| 4. Neumes | `layout.ts` | Puts signs together by where they stand: an ὀλίγον with a κέντημα over it rises three steps, with a κέντημα at its side two |
| 5. Melody | `score.ts` | Gives φθορές, μαρτυρίες and the letters of the ἴσον their notes and writes a score the engine can play |

**The μαρτυρίες check the reading.** Between two of them the steps of the neumes must add up. Where they do not, something was misread, and the app marks that stretch in red. The melody then goes on from the printed μαρτυρία, so one misread neume does not shift all the rest.

**The printed ἴσον is sung.** Many new books print a red letter over a small arc where the ἴσον changes. The reader takes it as a sign of that neume, and the drone holds that note from there on. The letter does not say the octave: the drone takes the middle one, or the lower if the melody is well under it. Μ lets the drone go along with the melody.

Bar lines, the numbers beside them, tempo marks and large first letters are passed over.

**The user has the last word.** Neumes the reader is less than 60% sure of are marked in yellow. Every neume can be tapped and changed, removed or added, and the melody and its checks are worked out again at once. A sign that cannot be sung where it was read is left out and marked.

## How well it reads

Measured on pages the network never learned from. A neume counts as wrong if anything about it differs, even one dot, and so does one too many or too few.

| Pages | Neumes | Right |
|---|---|---|
| 5 photos taken with a phone, from two books printed in red and black | 579 | 95.0% |
| 32 pages of the Δοξαστάριον typeset by computer, drawn as phone photos | 4,339 | 98.6% |
| 15 hymns in the 1905 scan, against the transcriptions in `scores/` | 1,412 | 94.8% |

On the drawn photos about seven in ten of the wrong neumes were marked as unsure, and one in 200 of the right ones. On old print the usual mistakes are small signs: a missed γοργόν or a speck taken for a δίεση.

**About the phone photos.** The project owner sent eleven, of pages that curl and lean, eight of them saved on their side. Before the network had seen any, it read 73.0% of these neumes right. It was then taught with six of the photos and tested on the other five, which gave the 95.0%. If only the neumes count and not the small signs on them, that is 98.4%. Of 31 printed letters of the ἴσον it found 30. The network in the app learned from all eleven afterwards, so there is no photo left to test that last step on, and other pages of the same two books should read at least this well. A book with other types may read worse until lines of it are taught too. The usual mistakes are in the first and last neumes of a line, where the page curls away.

## What the network learned from

- **A Δοξαστάριον** of Πέτρος Λαμπαδάριος, in a version typeset by computer in 2021, sent by the project owner. The file says exactly which sign stands where, so the pages could be drawn as photos: tilted, curved, shaded, blurred, noisy. About 620 pages were used, most of them twice, and 32 pages kept only for testing. The rights of that version are not settled, so **no page, picture or font of it is in this repository**. What is here is the network's numbers, from which no page can be made again.
- **The Ἀναστασιματάριον of 1905**, the source of the [traditional melodies](hymns.md), out of copyright. 151 of its pages were used. Their signs were sorted by shape and by the first version of the network, and the φθορές and rare μαρτυρίες were named by eye. The pages of the hymns in the second row above were kept out.
- **Eleven phone photos** of two recent books, sent by the project owner: 100 lines with 2,720 signs, marked by the earlier network and corrected by eye. The rights belong to the publishers, so neither the photos nor the marked lines are in this repository.
- **The EZ fonts** in `web/fonts/`, for φθορές that are rare in the books, and common fonts for the letters of the ἴσον.

Other programs that read neumes exist, such as the one of Neanes. None of their code or data was used.

## Teaching it again

`tools/train-reader/` has the network (`model.py`), its training (`train.py`) and the step that writes `src/reader/weights.ts` (`export.py`). They need Python with PyTorch, OpenCV and Pillow, and the DejaVu and Liberation fonts. `train.py` says at its top how the marked lines must look. The marked lines are not in the repository, for the reason above.

A sign the reader should learn needs a name in `CLASSES` in `model.py`, marked lines that have it, and its meaning in `layout.ts`, or in `score.ts` if it is a φθορά. `train.py` can start from a network that knows fewer signs, if the new names stand at the end of `CLASSES`.
