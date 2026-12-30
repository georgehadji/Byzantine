# How it answers the hand

On 30 December 2026 George sent 17 groups of rules for interfaces that feel like things one can hold. This is what became of each. The arithmetic is in `src/motion.ts`, with its tests; `web/glide.ts` moves things by it, and nothing else in the app needs to know how.

| Rule | In the app |
|---|---|
| Answer as the finger comes down | Neumes, bars of the chart and every control are tinted at once (`web/press.ts`), and let go when the finger slides 10 px beside them. The action still waits for the finger to leave. The clock of the sound is read with its delay (`web/playback.ts`) |
| Move one to one, from where it was taken | A panel follows the finger on its heading. The knob of the line of time is taken where it is and does not jump under the finger |
| Can be interrupted | A panel can be caught on its way in, and turns back from where it is seen. While it leaves, what is under it already answers |
| Springs | One that comes to rest without swinging (damping 1, 0.3 s), and one that swings a little, only after a throw (0.8, 0.3 s) |
| Hand over the speed | A panel goes on with the speed the finger had in its last tenth of a second |
| Where a throw would end | A panel closes when its throw would carry it past a third of its way, not by where the finger left it |
| Come and go the same way | Panels rise from the lower edge, where the thumb is, and leave by it. The page and the chart glide back to the melody |
| Hint at what comes | The dark behind a panel follows the finger, and the handle over its heading says that it can be pulled |
| Soft edges | A panel pulled up, and neumes pulled past their largest or smallest size, follow less and less and then return. The page itself scrolls as the phone does |
| Details of gestures | A tap has 10 px of play; a pinch keeps the neume under the fingers in its place; while the user looks at another part of the page or the chart, the app does not pull it back until 4 seconds after the finger left |
| Smooth frames | Only `transform` and the darkness change while a panel moves. The speed does not depend on how long a frame is |
| Materials and depth | The dark behind a panel, and edges where the list fades instead of being cut. **No glass or blur**: the app looks like paper, and blurring costs the phone what it needs to compute the sound |
| Several senses | Sound and light go together, as they did. **No vibration**: nothing in the app is confirmed with one |
| Less motion | When the phone asks for it, panels fade in place, the page and the chart jump, and nothing springs. With more contrast, panels have a line around them |
| Letters | Large Didot headings stand a little closer. **The phone's own font is not used**: the app brings GFS Didot and Noto Sans, so that it looks the same everywhere and has every old accent |
| The eight principles | Kept as `docs/design.md` and `docs/accessibility.md` tell. The way back is always there: ✕, the back button, a tap beside, or a pull |
| How to work | Tried with real touches in a browser and in the emulator; not yet with a hand on a phone |

Also left out, because the app has nothing they would serve: stretching or blurring what moves fast, a wait for a second tap (no double tap exists, so a tap acts at once), and lists of cards to flick through.

No gesture is the only way to anything. The settings are a page and not a sheet, so they are not pulled.
