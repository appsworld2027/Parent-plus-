# Backlog round, joined: what is expected, written before the first run

P339, 27 Dec 2026. Build under test: 9d3492917 (v6/backlog-1, #919). Compared with 8297eec2a where a "before" is needed. Fictional data, nothing hosted. An expected result is not changed after a run; a wrong one is corrected in a dated line at the end.
Answers: **gone** (PASS), **half** (FAIL, what is left is named), **still there** (FAIL). Surfaces: **B** built app on fixtures; **R** real local sign-in, REST and database; **D** local Postgres with every SQL file; **C** code run directly. Screens at 390 and 320 wide. The rows 13709, 15016, 15017, 15018 and 1101 take over the words P336 pushed in `Q336a-backlog-round-two/EXPECTED.md`, "Part two"; here is only what is added.

| Row | Surface | Gone means | Control and neighbours |
|---|---|---|---|
| 1101-slow | B | 400 kbps, 400 ms, processor 4 times slower, empty cache: coach's sign-in, parent's sign-in and a visitor's page each usable in at most half the time 8297eec2a needs on this machine, and clearly less than 16.5 s | The same script on both builds. Each way in does not fetch the first file of another way |
| 1101-today | B | Signed-in coach on the slow line: Today stands no later than before, and never an empty white page on the way | Same script on both builds |
| 1101-offline | B | Today is there and the screen says nothing is wrong; line off: a tab opened before opens; one whose part is not there gives a sentence and Try again, the bar stays, and with the line back it opens (by itself or on one tap). A reload without the line is the browser's, as before | After all parts came (`data-parts=here`) every tab opens offline |
| 1101-drop | B | A part cut in the middle, or answered 500: sentence and Try again; Try again opens the screen | Coach, parent and visitor |
| 1101-hang | B | A request that never answers: loading is shown, within about 30 s a sentence and Try again, one tap opens the screen; other tabs work meanwhile | Coach, parent and visitor |
| 1101-new | B | All old files gone (404), a new first page: going to a tab gives a sentence and Try again, that tap opens the app again in the new version; at most one reload per tap, never a loop; still signed in; words typed before in a message or set-up are not lost without a warning | A part of the old version already fetched opens without a reload; same version with one missing file does not reload for ever |
| 1101-off | B | V6 off opens to sign-in and to its first screen as before | |
| 13709 | D, R | As P336 wrote. Also: a guess made to fail after its answer still counts; two calls at one moment do not give more than 20 | An honest coach writes 40 everyday notes and messages about own children after the limit and none is refused; owner and Admin not limited; a second coach has a count of their own; after 24 to 28 hours it is over |
| 15019 | B | The names sheet, "Take it away" with a closing of 2 s: the focus stands beside the answer when the sheet is gone, never on the page itself | Normal speed too; the keyboard goes on from there |
| 15020 | C, B | Hindi and Spoken English: the app's own next step and sentence for home, in a group note, raise no question about "Hindi" or "English"; every course | "Riya" written into the same note is still asked about; the coach's changed sentence is still read |
| W5 | C | "at the house of Riya", "at Riya and Om's home": the place holds no name | "House of Dance", "at my home", "old age home" stay; no name becomes a class |
| 504 | B | Fees, Enquiries, a child's page (connected family too), Your page is ready: the name of each control holds the words seen on it, in their order | A button made wrong on purpose is found; every other V6 screen still has none new; each new name is a sentence one can understand |
| Walk, coach | R, B | New coach from Welcome through sign-up, profile, week, look, to a published page: every step goes on, nothing is cut at 390 or 320, the page opens for a stranger, no error in the console, nothing is lost between parts | |
| Walk, parent | R, B | Parent: sign-up, first child, Home, every tab, at 390 and 320 | |

Not in this round: vernacular rows, a real phone, a screen reader, hosted file storage, anything hosted, the complete suites (GitHub's). `week-read` is in the repository and NOT DEPLOYED; it is read as code only.

## Corrections, dated

None.
