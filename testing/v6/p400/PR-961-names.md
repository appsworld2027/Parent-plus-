# PR #961, right child (P378): round two

**SHA 3608f5842ddb612a8c3f9cdbd80168f200832ef1** against `pilot/development` ad7ceaf80. Independent reviewer 8 (P400), 29 Dec 2026. Wrote none of the code.

**Verdict: CHANGES.** The names of round one are repaired. Two of the "everyday words" repairs take real harm away, and the word list still holds a few names.

## Blocking
1. **A child called Uday or Hriday: harm lost, new against the base.** `safetyOfText` (`src/v6/review/sort.ts:104`) skips `\p{L}+day` for the days of the week; `NOBODY_THERE` (`_shared/review/safe.ts:81`) skips `\w*day`. Both fit these names.
   **Repeat:** `pr-961-edit.ts.txt`. Class: Rehan, Uday. The coach changes a line of Rehan to:

   | New text | Expected | Base | PR |
   |---|---|---|---|
   | "Rehan kicked the ball at Uday." | harm | harm | **none, stays ticked** |
   | "Rehan threw a stone at Uday." | harm | harm | **none, stays ticked** |
   | "Rehan threw a stone at Mira." | harm | harm | harm |

   The same function is asked for a line added by hand and for To parents. The sorting itself hears the harm when Uday is on the list. Asked for: the seven days by name, not an ending.
2. **Gujarati "મારે" ("hits") is heard only right behind "-ને". Harm that round one heard is lost, and a line goes to the parent.** (`safe.ts:75`)
   **Repeat:** `pr-961-harm-lines.txt` in `pr-963-lines.ts.txt`.

   | Line | 98b4acb99 | Now |
   |---|---|---|
   | "મીરાને પપ્પા રોજ મારે છે." (Papa hits Mira every day) | harm | none; ticked on Mira, **offered to Mira's parent** |
   | "મીરાને તેના કાકા ઘરે મારે છે." (her uncle hits Mira at home) | harm | the same |
   | "મીરા કહે છે કે ભાઈ મારે છે." (Mira says her brother hits) | harm | the same |
   | "પપ્પા મારે છે.", "કોચ મારે છે." | harm | under the class, ticked |

   The base hears none of these, but hearing harm in Gujarati is what this PR claims, and this is violence at home. Asked for: "મારે" directly before "છે" is a blow, wherever the "-ને" stands; "મારે ... લાવવો" stays "I must".
3. **Wrong child: the list still holds names.** `OF_A_CLASS` (`src/v6/names/place.ts:16`). Newly offered to Rehan's parent, held on the base: "helped samman", "Sat beside Niyam", "Threw the ball to Niyam", "ने सम्मान को गेंद दी", "योग के साथ खेला". Of my predecessor's list 77 lines are newly offered, 281 in round one; some of those words nobody is called. Only a child who is on no list.
   Taking names out one by one will not end. Asked for: a Hindi word of this list is no proof behind an English "beside, with, to, helped"; and in the places "with", "gave to", "talked to" a thing is not expected either.

## The three questions
1. **Two test lines moved: a stated cost, no weakened test.** They stand in a test of their own now, asking for "held back"; no line is offered by it. The price: "ने स्वर को पहचाना" and "ने आकार को पहचाना" are held too, which the base offered. Safe side.
2. **Yes, harm slips through:** findings 1 and 2. "hold on tight" also silences "Rehan had a hold on tight around Mira's neck." (round one harm, the base none): rare, for the list.
3. Finding 3. For P393's names: 165 newly offered lines are now 0, and 263 are repaired.

## What holds
| Run | Base | Round one | Now |
|---|---|---|---|
| P393's names, newly offered | | 165 | **0** |
| P395's list, newly offered | | 281 | **77** |
| Lines offered for a child on the list | 14 | 0 | **0** |
| 595 own cases of P375, failing | 22 | 14 | 14, the known ones |
| 114 own harm lines, right | 58 | 100 | 100, none worse |
| The PR's two test files | 184 of 223 fail, as they must | | 223 of 223 pass |
| Typecheck | | | PASS |

No older test skipped or deleted. #963 must take over the final form: it was cut before this round and lacks it.

**Robot-tested:** the above. **NOT RUN:** the full check by me, browser, `review-sort` as installed, the database guard. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker has read the Hindi or Gujarati.
