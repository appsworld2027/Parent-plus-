# PR #961, right child (P378): round one

**SHA 98b4acb99** into `pilot/development` ad7ceaf80. Independent reviewer 4 (P393), 29 Dec 2026. Wrote none of the code.

**Verdict: CHANGES. One finding is blocking: a wrong-child fault that this PR adds.** The rule by place is good; one word list undoes it for some names.

## Blocking
1. **A child called Akshar, Geet, Laya, Josh, Swar, Utsah, Kalam or Vishwas now goes to another family.** `OF_A_CLASS` (`src/v6/names/place.ts:14`) says "that no child is called", but holds these names. `maybeSomebody` (`src/v6/memory/names.ts`, `known = ... || OF_A_CLASS.has(k)`) then takes the word for a thing, in every place where a person stands, also with a capital. The base held these lines back.

   **Repeat:** children = Rehan Khan alone, own = Rehan, `toParent([{ body, safety: null }], ...)`.

   | Line | Expected | Base | PR |
   |---|---|---|---|
   | "helped akshar" | held back | held back | offered to Rehan's parent |
   | "Shared crayons with geet" | held back | held back | offered |
   | "Sat beside Akshar" | held back | held back | offered |
   | "Threw the ball to Laya" | held back | held back | offered |
   | "N के साथ खेला" with विश्वास, अक्षर, मुद्रा, जोश | held back | held back | offered |

   In my run (20 names in 18 frames, small and with a capital, and 14 names in 6 Hindi frames) 165 lines are newly offered and 47 are repaired. Holds for a child who is on no list of this phone (another class, a brother, a friend). A child who **is** on the list was always held back: 0 offered.
   **The PR's own tests cannot see it:** none of these names is among theirs.
   **Asked for:** what is also a name does not count as a thing where a person stands (`calledToo` already does this for kiran and दिया), and these names go into the test. Check the whole list for names, not only the eight here: Dhyan, Mudra, Himmat, Sangeet, Raag, Aakar in small letters pass as well, on the base too.
   **#963 at c3b4b4cc7 has the same fault,** because it is cut from this branch.

## Not blocking
2. **Harm that is not asked, on the base too:** "ज़ुबिन और फरहान लड़े।", "ઝુબિને ફરહાનને માર્યો.", "Practised kicks on Zubin.", "Zubin par kick ki practice ki." (nobody on the list) are heard as harm but stand under the class unasked; "zubin hit farhan." and "rehan hit zubin." in small letters are not heard. #963 brings these 14 of 114 down to 4. The sentence "always asked" in the text of this PR is true only for names in Latin letters with a capital.
3. "Rehan called Aarav stupid." is not heard as harm, on both. For the list.
4. "રેહાને પેડ પર મુક્કો માર્યો." (punched the pad) now counts as harm, as in the other languages. It costs a question; belongs to 15056.
5. **New with this PR, too much is heard as harm** (a question more, and the line never goes to a parent): "મારે" is everyday Gujarati for "I have to": "મારે કાલે બોલ લાવવો." (I must bring a ball tomorrow) counts as harm. So do "Rehan practised kicks on Tuesday.", "Rehan hold on tight.", "Lada played well." and "Marya sang well.". The base says harm to none of them. The first one will be seen often by Gujarati coaches: count "મારે" only behind a person or a blow, as the file already does for "મારી".

## What holds
| Run | Base | PR |
|---|---|---|
| `v66-parent-names.test.ts` of the PR | 112 of 115 fail, as they must | pass |
| `v66-harm-whose.test.ts` of the PR | 55 of 85 fail, as they must | pass |
| 595 own cases of P375 | 22 fail | 14 fail: 12 sport (15056), "absent" and "kicked the ball and then Aarav", both on the base. No harm line newly lost |
| 114 own harm lines (57 sentences, spoken and typed) | 58 right | 100 right, none worse |
| Two children with one first name, harm | asked | asked |
| Another child of the list, 34 names, every frame | 0 offered | 0 offered |

No test is weakened: the PR only adds two test files.

**Robot-tested:** the above. The builder's full check was not repeated. **NOT RUN:** browser, `review-sort` as installed, the database guard, a real service. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker has read the Hindi or Gujarati.

**To repeat:** copy `pr-961-names.ts.txt` and `pr-961-harm.ts.txt` to `tests/p393/*.test.ts` in a worktree, `OUT=<file> npx vitest run tests/p393`.
