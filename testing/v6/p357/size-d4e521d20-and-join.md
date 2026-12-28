# P357: `v6.6/size` d4e521d20, #943 8deea5521, `v6.6/join-next` 6aac27212 (28 Dec 2026)

| Commit | Verdict |
|---|---|
| `v6.6/size` d4e521d20 | **MERGE.** No screen was found without its words |
| #943 `v6.6/check-step-2` 8deea5521 | **MERGE.** Over join-next it adds two browser tests, their pictures and small test repairs |
| `v6.6/join-next` 6aac27212 | **No fault left on a screen of record, check, share and phone store; not yet to be merged:** its checks are red and it lacks the two above. All reds looked at are tests, below |

## The words in two parts
First download: coach **392** KB (442 before), parent 387, both of 450; visitor 533 of 600. 679 of 3,341 lines come first, a script finds them from the code, all come with the app. A word that is missing would be an empty place without any error, so:
- **Every missing word was made to report itself** (a change on this machine only, proven to hear): 228 browser tests of everything before the app and around it (Welcome, account, password, invitation, roles, a parent's page and app, offline, sign-out, lost answers): **none missing**.
- **On the published build** the file with the words answered 4 seconds late, with 404, and with a cut line: never an empty button; the frame of the app stands, then "We couldn't load this, Try again", and Try again brings Home. Without a connection after one visit, Record and the review open with their words (P353's test, run here).
- The ways the script cannot see were searched: words named in data files (none), names put together with `+` (none found). The app has no second language; wording published by the founders is asked first and is not touched by this.
- `production.spec` 11 of 11, `first-words` and `first-load` 13 of 13, `check:library`, typecheck.

## `v6.6/join-next` 6aac27212
My MEDIUM at 320 wide with 200 percent text was answered in the test, not on the screen: it now taps the middle of what shows of a row that is taller than the page. That is fair, the switch can be scrolled to and tapped, and I take the MEDIUM back. **LOW** stays: "Capture" breaks into "Captur / e" there.

| Red on GitHub | Why |
|---|---|
| `menu.spec.ts:39` | Repaired in 8deea5521 (run here, green) |
| `phone-store.spec.ts:86`, an empty store | Unsteady: Home asks the store in the same moment as it shows. Let it ask that Home stands, not when the store was asked |
| `crec.spec.ts:97` | The sentence was changed in #940 ("The sound is not on this phone. …"); the test has the old one |
| `looks.spec.ts:11` | The new line "Theme" on the next class names another week than the prototype's sample |
| `parts.spec.ts:86, 90` | The bar of progress is no longer on V6.6's student page (`progress: at('student', 7, '.bar')`); the test needs another place for it |

The last three are read from GitHub's log only.

## NOT RUN
A phone's app (there the words come in one file in any case), Safari, a real slow line.

# #943 `v6.6/check-step-2` 6387ed82d, the difference to 8deea5521

**Verdict: MERGE**, on a green `ready-to-merge`.
- An unknown share says "Your notes stay."; an AI answer of a wrong shape counts as no answer (15103); what waits is headed "Not saved yet" with where it will go (15104); what is missing at Save stands in a part that is read aloud (15106, by reading).
- Run here: 32 component tests, `check-step.spec` 27 of 27, typecheck. The waiting page was looked at.
- **LOW, new:** the page stays "Not saved yet … it's tried again by itself" after the connection is back and the words were sent once (4 seconds later still). It says too little, never too much; the coach may wait for nothing. Repair: let it follow the outbox, as Recordings does.

**NOT RUN:** a real screen reader.
