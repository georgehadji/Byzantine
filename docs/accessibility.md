# Accessibility

The aim is WCAG 2.2, level AA, and Android's own advice (targets of 48 dp). What the app promises, and where it is kept:

| Whoever | finds | Kept by |
|---|---|---|
| does not see the screen | a name on every control, each phrase as one button that reads its words, the neume under the button "i" explained in words with the ones before and after it, the notes, the messages and how many melodies a search found announced, Greek words marked as Greek in the English app | `web/index.html`, `web/neume-view.ts`, `web/sign-panel.ts`, `web/draw.ts` |
| uses a keyboard or a switch | every action, in the order of the screen, with a ring on what has the focus; Space plays and pauses; the arrows walk through the phrases, so that they are one stop and not two hundred | the same, `web/main.ts`, `web/read.ts` |
| sees poorly | words at 4.5 to 1 or better and edges at 3 to 1, 7 and 4.5 when the phone asks for more contrast; the phone's text size up to 200%; larger neumes by two fingers or in the settings | `web/style.css` |
| does not tell colours apart | a line under the sounding neume and over the repeated part, hollow bars for the attracted notes, an arrow for "too high" and "too low" | `web/style.css` |
| does not spell as the books do | a search that takes a melody without accents, with one ι for another, or in Latin letters | `src/search.ts` |
| holds or drags with difficulty | the button "i" in place of a long press, targets of 48, no gesture without a button beside it, no message that runs away | `web/index.html` |
| is disturbed by movement | no sliding and no springs when the phone asks for less: panels fade in place | `web/glide.ts`, `web/slide.ts` |

`test/accessibility.test.ts` measures the colours and looks for controls without a name.

Of the 130 general guidelines that George sent on 30 December 2026, those that fit an app of this kind are kept too: no heading is cut off, whatever is pressed shows it, a wait for the sound longer than 0.3 seconds is shown, and every field has its name in sight. Two are left out on purpose: the fonts of the neumes do not "swap", because until they load a reader would see wrong letters in place of neumes, and nothing in the app is confirmed with a vibration.

Known limits:

- Most neumes are narrower than 48, as in print. The equal way to them is the button "i" with its two arrows.
- The chart is described in one sentence, not note by note. The same notes are told by the button "i".
- No one who uses TalkBack every day has tried the app yet. The names were read from the browser's accessibility tree, not heard.
