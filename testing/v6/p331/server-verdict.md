# P331: `v6/bl-server` (P328): Will and May, C5, 13749

Reviewed 27 Dec 2026: **`42016255e`**, against `1784f001b`. A verdict counts only for this commit, and for SQL only for the blob named. Fictional names only; nothing hosted was touched.

| Item | Verdict |
|---|---|
| C5, SQL `202612254410`, blob `6ba0a98d8c88855e3fb2b7f574f4c61b949f6c7b` | **PASS** |
| 13749, `src/parent/ClassMedia.tsx` | **MERGE** |
| 13540, SQL `202612254400`, blob `b3e967c1d0ff0685ff628fbfde5546b9226efcce`, and `OPENING_WORD` in the app | **NOT PASS** |
| The branch as a whole | **CHANGES NEEDED**, for 13540 alone |

## 13540: a child who is spoken to still goes through
All 69 lines of my first list stay refused and 21 of 22 ordinary questions pass; app and database agree on every line. But the list written after reading the rule ([will-may-2.mjs](will-may-2.mjs)) has 34 lines that name the child, and **28 of them go through in silence**, in the app and in the database.

**N1 (must, S3).** `src/shared/childNames.ts`, `ASKED` and `REST`. The rule asks for the plain form of a verb and a question mark. English says the present in the same form, and *read, put, set* are also the past. So a remark to the child with a question behind it passes:
- "Will you sing so nicely, can you teach us?" · "May I like your painting, can I keep it?" · "Will you read so well today, shall we go on?" · "Will I put your painting on the wall, okay?" · the same without the comma, as a voice note writes it.

**N2 (must, S3).** `WISHED`. A word to May about her week reads as a wish, and here no question mark is asked for: "May this week bring your own brush", "May every day bring your brush", "May this week be your turn to lead", "May this week be kind to Om".

P314 ruled that a sentence which names a child stays refused. These name her or him.

**A repair exists.** Tried in the app's pattern only, in my own copy, not pushed:
- behind the verb, not passed over when the same sentence goes on with `so, can, shall, may, will, okay, ok, thank`, or with a comma and `right, you, what, how, I, we`;
- a wish only with "be" and one of a short list of good words (*bright, happy, lovely, full, ...*), not with "bring".

Result: 26 of the 28 are refused again, all 69 and all 61 of P328's `STILL_A_CHILD` stay refused, no line of my first list is lost. Price: four of P328's 34 ordinary openings are refused again ("May I know if you will come?", "May the new year bring joy!", "May this Diwali be a happy one.", "May your weekend be restful."). Longer word lists can win some back. The wishes were not part of the fault; leaving them out altogether is also right.

**I accept:** "Will you teach sings well?" and "Will you meet every day plays the drum?" (nobody writes so); "Will you bring crayons?" said to Will himself (nobody can tell); Can and Do on the same terms as Will and May.
**S4:** a question in quotation marks, “Will you join us?”, is still refused.
Long texts built to be slow: at most 27 ms for 4,500 letters.

## C5: every answer is the same, and it is about ten times faster
Read line by line; each short cut skips a pattern that could not have matched, and is asked again where the text changes.
- **P328's comparison is sound:** two whole databases, so the old check calls the old helpers; whole answers; whole pages, FAQs and class lists; the steps between.
- **Mine** ([other-answers.py](other-answers.py), other texts, PostgreSQL 16, old and new side by side and the new again in another order on another connection): 3,674 questions in three seeds, texts up to 400 pieces long among them, 500 children, NULL and empty: **0 different**. All kinds were refused among them.
- **It can see:** three faults planted by me (one word of one alternative gone, claim and address changed over, one guard too narrow). The first version of my list missed the third, because its phrases held only plain spaces. I repaired the list; then all three were seen, and the real file still showed 0.
- **Time**, a page of 12 texts, first call of a fresh connection: 1 child 442 → 43 ms; 50 children 511 → 45; 500 children 1,098 → 110.
- Names, arguments, rights, owner and settings of every function as before; four new private ones for the owner only; runs twice; in either order with 4400; the way back brings every function back to its old fingerprint.
- Not proven: another version of PostgreSQL. Before it is applied, please read the hosted version. If it is not 16, `same-answers.mts` should run on that version first.

## 13749
A refusal of the question itself (42501) now takes the photo away. No line and a sign-in that ran out still leave it, as before. The six tests ask the real row security.

## Ran by me on `42016255e`
Type check clean; 1,024 unit tests of names, public texts and page checks; 14 component tests of the class photos. Two databases with 267 and 269 SQL files.

## When does it become a YES?
Send me the new commit and the new blob of 4400: I read that difference only. C5 and 13749 need no second look while blob and file stay the same.

## NOT RUN
The whole suites here; GitHub's run on this commit was cancelled before it ended, so it proves nothing; real file storage; anything hosted.

# Second read: `18ece3154`, 4400 with blob `b8381ed1656a18e5c7f205ec5e4aeb25d2968027`: **still NOT PASS**

27 Dec 2026. Read: the difference from `42016255e`. The only change is that a sentence may open with a quotation mark, or follow a closed one.
- **That change is right.** All 22 ordinary questions of my first list pass now, all 69 lines that name a child and all 64 of P328's stay refused. A closed quotation in the middle ("Our star is "Will" Will you clap?") opens nothing.
- **N1 and N2 are still there:** the same 28 of 34 lines go through (app pattern; a test of P328 holds the database's to it letter for letter). P328 had not read them when it wrote this commit. Blob `b3e967c1d` is replaced and is never to be applied.
- `202612254410` is unchanged, `6ba0a98d8`: PASS stands. 13749 unchanged: MERGE stands.
- NOT RUN on this commit: the database side, the whole suites.

# Third read: `a9c425441`, 4400 with blob `6f0625d65ce27016fc550f391b733d9910effcac`: **PASS, and MERGE for the branch** once `ready-to-merge` is green on it

27 Dec 2026. Read: the difference from `18ece3154`. The verdict counts only for this commit and this blob; `b3e967c1d` and `b8381ed16` are never to be applied.
- **N2 closed:** wishes are out. **N1 closed:** a second sentence, a comma that is no list, a dash, "okay", "right?" behind the question leave the child a child. It is stricter than my own trial.
- **App and database, both lists:** all 69 lines of the first list and 32 of the 34 of the second stay refused; the other two are the oddities I accepted ("Will you teach sings well?", "Will you meet every day plays the drum?"). All 22 ordinary questions pass. App and database answer alike on every line. All 107 of P328's `STILL_A_CHILD` stay refused, all 41 ordinary openings pass.
- The lower bound in the random test ("enough texts hold an opening") is no bound on a fault: accepted.
- Prices, accepted: "Will you bring crayons (wax)?", "May the new year bring joy!".
- Long texts built to be slow: at most 21 ms for 4,500 letters in the database, 1 ms in the app.
- Ran: 673 unit tests of the names rule, and my two lists with both files put in. `202612254410` (`6ba0a98d8`) and 13749 are unchanged, their PASS and MERGE stand.
- NOT RUN: whole suites here (GitHub was still running), PostgreSQL other than 16, anything hosted.

# Fourth read: `09e359a29`, 4400 with blob `d711f6474a87a9710be2dd4b8271a5bc0993bf19`: **PASS, and MERGE for the branch** once `ready-to-merge` is green on it

27 Dec 2026. Replaces the third read. Read: the difference from `a9c425441`. The verdict counts only for this commit and this blob; `b3e967c1d`, `b8381ed16` and `6f0625d65` are never to be applied.
- Narrower than before: only Will and May, no "he, she, his, her", no free noun, after May no "you", no *read, put, set, like, want*, no words of praise, one question mark.
- **App and database, both lists:** all 69 lines of the first list and 33 of the 34 of the second stay refused; the one left is "Will you meet every day plays the drum?", which I accept. All 22 ordinary questions pass. App and database answer alike on every line. All 127 of P328's `STILL_A_CHILD` stay refused, all 35 ordinary openings pass.
- 21 fresh lines of mine: what passes is a real question ("Will your son come?", "May we show your painting?"). It may be said to Will or May as well; nobody can tell, and the ruling allows it.
- Ran: type check clean; 688 unit tests of the names rule, and my two lists with both SQL files put in. `202612254410` (`6ba0a98d8`) and 13749 are unchanged, their PASS and MERGE stand.
- NOT RUN: whole suites here (GitHub was still running), PostgreSQL other than 16, anything hosted.
