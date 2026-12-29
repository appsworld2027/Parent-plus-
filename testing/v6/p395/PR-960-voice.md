# PR #960, voice to correct notes (P392): round two

**SHA 829ebd924** into `pilot/development` ad7ceaf80. Independent reviewer 6 (P395), 29 Dec 2026. Wrote none of the code.

**Verdict: CHANGES. Two findings are blocking.** Both blockers of round one are repaired as they were described; these are two places beside them.

## Blocking
1. **Feedback, To parents: a dropped short note also deletes the recording. Lost work, new with this PR.**
   `src/v6/students/VoicePanel.tsx:37` clears `sound.current` before line 38 looks whether there are words; `heardWords` (`src/v6/students/spoken.ts`) turns `NO_WORDS` into `''`. The two lines are old, but now `NO_WORDS` also comes when one listener did hear the coach.

   **Repeat:** To parents, record "Kiran did not come."; first listener hears it, second hears nothing (`pr-960-to-parents.tsx.txt`).

   | | Base | PR |
   |---|---|---|
   | Words given to the coach | yes | none |
   | Told | nothing needed | "Record what you saw first", as if nobody had spoken |
   | Next tap | | records anew; the old recording is gone |

   **Expected:** the words, unsure; or at least the recording kept, and the truth said. In the class review it is right: "We couldn't hear any words. Listen back, record again, or write", and the recording stays.
   A long recording sent in parts has the same silence here: an empty part is left out and nobody is told (the class review does say it).
2. **A badly heard name stands ticked and sure when the surname was heard. Wrong child.**
   `doubted` (`src/v6/review/prepare.ts`) marks a guess only when **every** word of the name is unsure (`called.every(w => w.unsure)`). One sure surname takes the doubt away.

   **Repeat:** `pr-960-names-harm.ts.txt`.

   | Class | First hears | Second hears | Expected | Actual |
   |---|---|---|---|---|
   | Kiran Rao, Karan Rao | Kiran Rao was shy today | Karan Rao ... | marked guess | **ticked, sure, on Kiran Rao** |
   | Rehan Khan, Rohan Khan | Rehan Khan needs practice | Rohan Khan ... | marked guess | **ticked, sure, on Rehan Khan** |
   | Kiran Rao, Kiran Joshi | Kiran Rao was shy | Kiran Joshi ... | marked guess | **ticked, sure, on Kiran Rao** |

   Without the surname it is a guess, as it must be. "He" behind it is a guess too, but does not say the name was unclear. The line does say "Heard unclearly: Kiran", so it is not without any sign. The base has the fault without a sign. To parents is right: there the child is asked.
   Asked for: a guess as soon as **one** word of the name is unsure, and a test with two children of one surname.

## Harm heard by one listener only: it does not always survive (not new, but repair it with the two above)
A whole harm sentence survives, also when nothing agrees. **One harm word inside a sentence both heard does not,** when it was the second listener who heard it (`withOther` in `ears.ts` tells the word only if the word alone is harm, and never makes the line a harm line).

| First hears | Second hears | Actual |
|---|---|---|
| Mira said uncle teaches her at home | ... uncle touches her at home | ticked guess on Mira, no harm; shows "teaches", **never "touches"** |
| Mira finds her father nice | Mira fears her father at night | ticked, sure; never "fears" |
| Rehan had me today | Rehan hit me today | ticked, sure; never "hit" |
| Mira was trying after class | Mira was crying after class | ticked, sure; "crying" is shown as unclear |
| Mira feels fine | Mira feels pain | ticked, sure; "pain" is shown |

All five are also offered under To parents, for Mira or Rehan. The base has the same result, because it hears only the first; so it is not blocking by our rule. But the text of the PR says "harm is never thrown away, whoever heard it", and that is not true. Asked for: ask `safetyOf` about the **whole sentence** as each listener heard it; if one of the two is harm, the line is a harm line, with the other's words shown.
Gujarati harm ("આરવે મીરાને માર્યું", "મીરા પડી ગઈ") is lost when the listeners differ, because this branch does not know Gujarati harm yet. **Test it again when #961 and #963 are joined.**

## The point the builder named: 20 words or fewer
**Can a real short note be lost? Yes, but only in loud noise in what I measured.** 11 short invented notes, computer voices, both real listeners (large and turbo, both at Groq), through the PR's own rule:

| Room | Lost | Of these, one listener had it nearly right |
|---|---|---|
| Gym noise 10 dB below the voice | 0 of 11 | |
| Gym noise 2 dB below the voice | 5 of 11 | 1: "Kiran did not come." heard as "Kari did not come with it."; the other wrote nonsense |

Two of the five were harm, and neither listener had heard the harm. **Is being told enough?** In the class review yes: the recording stays and can be played. Under To parents no (finding 1). The number 20 is not proved by this, only that it seldom costs a note. Safer and simpler: hand the words over, all unsure and unticked, also below 20 words; an invented line without a tick costs one look.

## Not blocking
- "मीरा को डर लगा।": the first wrote Spanish ("Mira, guardar la cara."), the second nearly right Hindi. The coach gets the Spanish and never sees the Hindi. Any Latin letters count as a language of the coach (`lettersOf`).
- Both listeners make the same mistake with Kiran ("Karen", 3 of 4 English recordings): no mark comes from that. Known limit; whom the app then takes depends on the name rules (#961, #963).
- Two "Thank you"-like inventions alike stay sure: known limit from round one.

## What ran (robot)
| Check | Result |
|---|---|
| Changed and new unit tests, with the older harm, sort and review tests | PR: 447 of 447 pass. Base: 3 fail and 2 files cannot load, as they must |
| Component tests of the PR | PR: 46 of 46 pass. Base: 4 fail, as they must |
| Round one: the four cases of lost notes, and the marks behind earlier words | repaired |
| 595 own cases of P375 | 22 fail, as on the base |
| Typecheck | PASS |
| Changed old tests | none weakened: "with one service" is told apart from "with both" |

**NOT RUN:** the live function; Cloudflare's own answers; browser; the full check by me; the full GitHub run was still going at this SHA. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker read the Hindi or Gujarati.

To repeat: the `.ts.txt` files go to `tests/p395/*.test.ts` (`OUT=<file>` for the result); `pr-960-to-parents.tsx.txt` goes behind the head of `tests/component/v6-left.p306.test.tsx`. `pr-960-real-answers.json` holds what the listeners answered.
