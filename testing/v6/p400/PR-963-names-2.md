# PR #963, right child part 2 (P388): round one

**SHA c3b4b4cc7** (cut from #961 at 98b4acb99) against `pilot/development` ad7ceaf80. Independent reviewer 8 (P400), 29 Dec 2026. Wrote none of the code.

**Verdict: CHANGES. Two blocking findings of its own, one inherited from #961.** Most of it is a real gain; the two are gaps in two new rules.

## Blocking
1. **A blow given to a child is now read as sport, and offered to the parents. Harm lost, new with this PR.**
   `withoutSport` (`supabase/functions/_shared/review/safe.ts`) turns "punch on/at/in/into the pad, bag, air" into "played" **before** the harm rules look. The guard only knows "gave", "got" directly in front of "punch"; "gave Mira **a** punch" and "got a **hard** punch" pass it.

   **Repeat:** `pr-963-lines.ts.txt` with the lines of `pr-963-punch-lines.txt`.

   | Line | Base and #961 | #963 |
   |---|---|---|
   | "Rehan gave Mira a punch in the air." | harm, asks | no harm; ticked on Rehan, offered to Rehan's parent |
   | "Rehan gave him a hard punch into the bag." | harm, asks | no harm; ticked, offered |
   | "Mira got a punch on the pad." / "took", "received", "felt" | harm, asks | no harm; ticked on Mira, offered |
   | "Zubin was given a punch on the pad." | harm | no harm, asks only who it is |

   **Expected:** harm. Asked for: when a blow is given, got, taken, received, felt or landed, or a person stands between the verb and the punch, it is never sport; with these lines in the test.
2. **Gujarati "-ને": the line of a child who is not in this class is ticked on another child. Wrong child, new with this PR.**
   `supabase/functions/_shared/review/names.ts` (the rule for the doer's "-ે") takes only "ે" off the word, so "રાજને" (**to** Raj) becomes "રાજન" (Rajan). It is not marked `soft`, so nobody is asked.

   **Repeat:** `pr-963-two-names.ts.txt`.

   | Class | Line | Base | #963 |
   |---|---|---|---|
   | Rajan, Mira | "રાજને ડર લાગ્યો." (Raj was afraid) | asks who | ticked guess on **Rajan**, offered to the parent |
   | Ishaan, Mira | "ઈશાને મદદ જોઈએ." (Isha needs help) | asks who | ticked guess on **Ishaan**, offered |
   | Ishaan, Mira | "આયશાને ડર લાગ્યો." (Aisha was afraid) | under the class | ticked guess on **Ishaan**, offered |

   Also Mana and Manan, Pari and Parin, Raja and Rajan. When both are in the class it is right. **Expected:** ask, as soon as the word can be read as "-ને" behind a shorter name.
3. **Inherited:** the word list of #961 (281 lines newly offered in P395's list, the same as #961 at 98b4acb99). Must come in from #961 round two.

## Not blocking
- **A name that is a word or is short, in a harm line, still stands under the class unasked:** "ved was crying.", "asha was crying.", "Practised punches on Zubin." (base too). "Rehan hit dawn.", "rehan pushed jo." are not heard as harm (base too; the second is said in the PR).
- "મીરાને પેડ પર મુક્કો માર્યો." (Mira was hit, or Mira hit the pad): the base heard nothing, #961 hears harm, this PR takes it away again. The PR says so. Safer: ask, since the ending "-ને" there can be the one who is hit.
- "अमीरा ने गाया।" with only Mira in the class is a ticked guess on Mira; base too. The PR says a loose likeness is asked: not for this one.
- "મારે કાલે બોલ લાવવો." counts as harm (from #961, said in the PR).

## What holds
| Run | Base | #961 (98b4acb99) | #963 |
|---|---|---|---|
| 595 own cases of P375, failing | 22 | 14 | **1** (pad, Hindi; safe side) |
| 114 own harm lines of P393, right | 58 | 100 | **110**, none worse |
| Names with an ending, 59 names against each other, 6 frames: ticked on the wrong child | 177 | 177 | **117**, but 7 of them new (finding 2) |
| Hindi "ne", "ko": newly on a wrong child | | | 0 |
| "Rehan was not there so Mira led the line." | the whole line on both | same | each child their own words |
| New tests of the PR | 97 of its new cases fail, as they must | | 443 of 443 pass |

No old test was changed or weakened (120 lines added, none removed).

**Robot-tested:** the above. **NOT RUN:** the full check by me, browser, `review-sort` as installed, the database guard. The Gujarati harm lines with two listeners wait for #960. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker has read the Hindi and Gujarati.
