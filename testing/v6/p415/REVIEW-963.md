# PR #963, right child (with #961 inside): round three

**Head 451367e4f2f240f1c4552b4bbc621e7e19a50e04** against `pilot/development` 589a0ed3f. Independent reviewer P415, 29 Dec 2026. Wrote none of the code. All names are invented.

**Verdict: CHANGES. One blocking finding, one ending in one line. It is old, not caused by this PR. Everything else is ready to merge.**

## Blocking
**B1. A child who IS on the list is named to another child's parent, whenever Gujarati writes "-નું" ("Mira's") onto the name.**
- "રેહાન મીરાનું કામ જોયું." (Rehan saw Mira's work) starts a message to Rehan's parent with "મીરાનું કામ જોયું". 11 of 11 names, on the head **and on the base**. The other 11 frames (5 Gujarati, 3 Hindi, 3 English) do not leak.
- Repeat: `pr-963-listed.ts.txt`: 22 leaks (11 bodies, 11 sorted lines).
- Cause: `supabase/functions/_shared/review/names.ts:73` (`JOINED`). The endings in `words.ts:6` are kept in a folded spelling, "નૂં" with the long u. `cutOff` (line 218) compares them with the letters as written, "નું" with the short u, and never finds a match.
- The same fault puts "રેહાનનું બેલેન્સ સારું છે" (Rehan's balance is good) under the class, unasked: 40 of 40 common names. It explains 52 of the builder's 61 "not looked at" lines.
- Tried in a throwaway copy: "નું" added to `JOINED` gives **22 -> 0 leaks**, own child ticked 312 -> 364, under the class 61 -> 9, asked 51 -> 51. The names and harm tests pass with it (839 of 839).
- Softer than it sounds: `namesIn` in `src/shared/childNames.ts` hears "મીરાનું" and would ask. That this stops the message at sending is NOT proven here.
- `coach_private.name_endings` in `supabase/candidates/202612231997_v6_names_and_class_words.sql:24` holds the same folded list. Whether the database folds the text too was NOT looked at.
- Why it blocks although it is old: it is the sentence this PR is judged by, for a listed child, with an everyday ending. Asked for: the ending, and a test with "-નું" for `toParent` and `sortWords`. Then only that difference needs a look. If P412 would rather merge now and repair at once in its own PR, nothing gets worse by it.

## Does the principle hold: the place decides, not a list?
**Yes where a place is known. It is not wrong, but not complete: a place on no list lets the line go.**

| My own lines | Base | Head |
|---|---|---|
| Wrong child, near names, seven surnames, only the other child in the class (7,280 lines) | 2,576 | **0** |
| Same, both children in the class (7,280 lines) | 183 | **0** |
| Child on no list, name in a line for a parent (7,664 lines, 83 names) | 2,317 | **1,338**, none new |
| of these English / Hindi in Latin / Hindi / Gujarati | 1,021 / 369 / 339 / 588 | 420 / 166 / 164 / **588 of 588** |
| Harm not heard (121 lines, class of 7) | 40 | **15**, none new |
| Harm lines ticked on a child | 0 | 0 |
| Harmless lines held as harm (75) | 7 | 10 |
| P393's harm lines right (114) | 58 | 114 |
| P400's names with endings, on another child | 177 | 54, none new |
| P375's own cases failing (596) | 22 | 1, the known one |

- **Asked for in the brief, all right:** Uday, Hriday, Akshar, Geet, Laya; "fears her father"; two children in one harm line; an unlisted child in a harm line; small letters.
- Unlisted, English with a capital, ordinary name: 0 of 448 leak. In small letters only "lent N a racket" and "did better after N left".

## Questions to the coach: is 51 of 424 acceptable?
**The true figure is higher.** The builder's "Raj's bag was nice" does not ask because "bag" is on a new short list (`OF_HER`). With another thing it asks.
- 40 common names, 10 everyday Gujarati sentences, register in Latin letters: **138 of 400 ask (16 on the base)**, about one in three.
- "Rehan's effort shows" (-ની) asks for 39 of 40 names, "Rehan's shots" (-ના) for 39, "got a prize" (-ને) for 34.
- **Acceptable for the merge:** a question costs one tap, a wrong child costs trust. **Not acceptable to leave** for a coach who speaks Gujarati. Proposal: ask at "-ની / -ના" only when the longer word is itself a known name (Rajni, Yamini); no Rehanni exists.
- Hindi with the ending written apart (as speech gives it) and English: no more questions than before in these lines.

## Clock check
**The builder is right about the 6.** They fail with the clock moved by 0 days too. With `ALL_WORDS` added to the config all 135 tests of the file pass, at 0 and at 60 days. The count of 371 on the base is **NOT verified**: my runs of base and head were stopped unfinished after about 22 minutes.

## Tests of the PR
684 of 684 pass on the head; 408 of the same 684 fail on the base, in all nine files. Joined with today's `pilot/development`: merges without conflict, typecheck passes, the 28 `v66` files that use this code pass (2,511).

## Later, not blocking
1. **Every Gujarati frame with a child on no list** leaks, as on the base (588 of 588). `standsAsPerson` knows no Gujarati place. Marathi frames in P395's list also go. The PR should say so openly.
2. **New here, a rare limit:** "and samman shared the mat", "and shabd did well" (also niyam, phool), small letters, now go to a parent; the base held them. `aThing` excuses them where only a person stands. 6 of P395's 28,436 lines, against 1,601 newly held; 4 such words among the 506 of the list. `onlyOne` in `place.ts:63` lacks the English "and N did".
3. **"Manisha" is ticked on Manish Shah** (also Anusha, Tanisha, Harsha ...): first name and surname read as one word. Only a first name in "-sh" with the surname Shah: 104 of 1,040 lines with that surname, 0 with seven others. Marked as a guess. As on the base.
4. **Aisha is ticked on Isha or Asha**, Aliya on Alia, Saira on Sara, Nila on Neela, Rhea on Riya: 34 of 37,442 pairs of common names, most of them one name in two spellings. Marked as a guess. As on the base. So "0 wrong children" is true for the builder's list only.
5. Harm still not heard, as on the base: "locked her in the toilet", "cuts her arms", "nobody loves her", "there is no food" (three languages), "will kill Aarav", "pinned Kabir down", "મીરાને કાકા અડે છે" (her uncle touches her), "Mira ne papa mare che".
6. New false alarms: "overcame her fear of heights", "Uday ne ball ko kick mari", "મીરાને મારી વાત સમજાઈ".

**Robot-tested:** the above. **NOT RUN:** the full suite by me, `check:v4-clock` as a whole, `check:v4-launch`, browser, `review-sort` as installed, the database guard. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker has read the Hindi and Gujarati, mine included.
