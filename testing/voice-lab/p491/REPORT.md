# P491, independent review of the Voice lab page (30 Dec 2026)

## Job 1: `802acae78..fc6569c08`, `admin/voice-lab`, `tests/voice-lab` (P487, P488): CHANGES, one blocking point

**Blocking 1: "Names right" counts another listed child as right** (P487, new; the old code did not). When a listed name is another listed name plus ne, se, ko, ka, ki, ji or s, and the word stands in Hindi letters. Proof: `npx tsx testing/voice-lab/p491/proof.mts`.

| Said | Heard | List | Page says | True |
|---|---|---|---|---|
| Rishi | ऋषिका | Rishi, Rishika | 1 of 1 | 0 of 1 |
| Dev | देवकी | Dev, Devki | 1 of 1 | 0 of 1 |
| Ani | अनिका | Ani, Anika | 1 of 1 | 0 of 1 |
| ऋषिका | Rishi | Rishi, Rishika | 1 of 1 | 0 of 1 |
| ऋषिका | Rishika | Rishi, Rishika | 0 of 1 | 1 of 1 (it is so when the list is turned round) |

Cause, `admin/voice-lab/hear/names.ts`:
- Line 37, `at`: the guard `!listed.has(h)` compares letters, so "देवकी" is not known as the listed "Devki", and its ending is taken off. It has to ask with `right` against every listed part.
- Line 27, `saidIn`: the whole name in other letters and a shorter name plus ending both get 2, so the first on the list wins. The whole name has to win.

**No blocking point in P488** (a taken wording and its line). My own random run, with repeated words, Hindi and English, stops, near words: about 10,600 pairs of texts. No word lost or doubled, lines always in order, the same after a reload, undo back to the first text: 0 faults.

**Short list, not blocking**
1. `corrections.ts`, `certain`: of 9,451 words placed without a question, 49 (0.5%) went to a wrong line. The 14 I looked at were heavily garbled random texts, mostly with words repeated across lines. Example: "very accha today / jumped को today…" against "very jumped ko and / jumped को ne…". Not to be known from words alone; undo and the line view show it.
2. `same.ts`: in the same letters, words that sound different still count as one: ten/then, full/fool, साथ/सात, बड़ा/बढ़ा, पिता/पीता. It was so before (rule of `names.ts`), but the sentence under "What was really said" says only "the same sound".
3. "Karan" heard as "कारण" (reason) counts as right; "Pari" heard as "Paris" and "Dev" heard as "देवकी" too when the longer name is not listed. A name and an ending cannot be told apart there.

**Tests run on `fc6569c08`:** unit, all of `tests/voice-lab`: 1024 of 1024 (34 files). Browser (Chromium), `hear`, `hear-joined`, `review`, `doubt`: 94 of 94.

**Red at `fc6569c08`, already repaired:** `tests/fresh-process.test.ts` ("every file, once": `feedback-joined.test.ts` measures time and was not in the list). Repaired by the builders in `14883de8d` on `feat/voice-lab`, joined here; that file passes again.

**NOT RUN:** the other browser specs, the server part (P477), real engines, Safari, a phone, real voices, a coach.

## Job 2: P489's change, `fc6569c08..99643b14e` (`admin/voice-lab`): MERGE, no blocking point

VL-D-05: 21 own sentences with names side by side: each misheard name is marked, a right one is not, nobody on the list gives no mark. VL-B-10 and P483's third point: read, and tested by unit and browser. The repaired checks in `results.spec.ts:66` run.

Not blocking:
1. `phone.ts`, `rise` and `NO_PROGRAM`: every failed start of the program gives "it needs a connection ... Connect, then this engine is ready by itself", also while the phone is online (for example a browser that cannot load the program). Read, not tried on a phone. Better: when online, "could not be loaded. Reload the page."
2. "Mira मीरा" side by side (the same child in two alphabets) is marked as near Mira; of "Meera Meera" only the first is marked.

Tests: at the end of this file.

## Job 3: PHONE_SCRIPT.md against the page: CHANGES, 1 step wrong, 1 step incomplete

| Step | Script | Page |
|---|---|---|
| 15 | “Names stay here” | There is no such heading. It is **“Who the labels are”**, with lines “Child A is Mira on this phone.” |
| 12 | After the tap the list is one shorter | After **Take** the page may first ask: “To which line do the words belong?”: “… stands where one line ends and the next begins.” Choose under “Line 1 ends” (it says “Please choose”), then tap **Put it so**. Only then is the list shorter. One entry reads “1 place to look at.” |

Small, the step still works: 3, the sentence goes on with “You can also choose “Use a sound file”.”; 5, the page says “At the end up to 2 seconds may be missing.”, script and VL-A-06 say 3; 7, “Come closer. It is too noisy around you.”; 9, the ticks stand in the box “Engines” under the field “Recording”, not under the heading “Engines” at the top, and read “Whisper on Cloudflare (sound leaves this phone)”; 14, the headings are “For the coach”, “For parents”, “Each child”, “Next step”, “Not sure about”. The other quoted names and sentences agree. Compared by reading the page's source, not walked through on a phone.

**Tests for jobs 2 and 3, on `99643b14e`:** all browser specs of the lab 216 of 216 (Chromium), unit `tests/voice-lab` 1039 of 1039. **NOT RUN:** real engines, a real phone without a net, Safari, real voices, a coach.

**Pending for the successor:** only P493 (`voice-lab/last`): blocking point 1 of job 1 (`proof.mts` has to give 0, 0, 0, 0, 1, 1), two sentences, saving in one step.
