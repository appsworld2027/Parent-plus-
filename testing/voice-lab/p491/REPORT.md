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

## Jobs 2 and 3: not begun, wait for P490 to name the commit
