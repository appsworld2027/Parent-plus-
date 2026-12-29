# PR #960, voice to correct notes (P399): round three

**SHA 15ce80f197e67d52c23daca717d39913b9aeb123** against `pilot/development` ad7ceaf80. Independent reviewer 8 (P400), 29 Dec 2026. Wrote none of the code.

**Verdict: CHANGES, for one reason only:** the hole the orchestrator already gave to P408 (after a page reload and "add more", earlier unsure words count as sure, `src/v6/review/work.ts` about line 137). I did not repeat that one myself. **I found no other blocking fault.** When P408's push repairs it, only the difference needs a review.

## Findings of round two, all repaired
| Finding | Now |
|---|---|
| To parents: a short note and its recording lost | Words are handed over. With no words the recording stays, the truth is said, the next tap reads it again; only the coach removes it. An empty part of a long one is told |
| Kiran Rao / Karan Rao, two Khans, Kiran Rao / Kiran Joshi | marked guess, **not ticked** |
| Harm word that one listener heard ("touches", "hit me", "crying", "pain", "मारा") | a harm line whichever listener heard it, unticked, both wordings shown, not offered to a parent |
| Second listener's good Hindi never seen | shown |

## Not blocking
1. **A turned meaning stays ticked.** "Rehan can jump." against "Rehan can't jump."; "was not shy" against "was now shy": ticked, and offered to the parent; both wordings are shown beside it. The V6.6 text says so (unticked only from two thirds, a name or harm), so it is no fault against the document; but the rule given to me was "every difference unticked". Advice: a "not" that only one heard waits for the tick too.
2. "Mira fears her father at night": ticked on Mira when the first heard "finds"; the word is missing in the harm list (P406, on #963).
3. Gujarati harm ("આરવે મીરાને માર્યું", "મીરા પડી ગઈ") is not harm here; it comes with #963. **Repeat it when both are joined.**
4. When one part of a recording has an unsure name, the same name in another sentence of that part becomes a guess too. Safe side; one tap more.

## The points to judge
- **Five earlier tests turned round:** right. They asked for words to be dropped, which was the fault. They now ask that both wordings arrive and that no word is sure: not weaker. `also` to `other`: the same cases, and more is asked.
- **"Who is this?" ticks the line by the answer:** right. The coach sees the unclear words in the same box and names the child; a harm line still never goes to a parent.
- **An empty noisy room gives an unticked invented line:** right price; nothing is saved without a tick.
- The other listener's wording, which may name another child, is only shown to the coach; I found no place that saves it.

## What ran (robot)
| Check | Result |
|---|---|
| P395's 41 name and harm lines, 88 short-note cases, 36 new pairs of mine (`pr-960-more.ts.txt`) | no word lost, no badly heard name ticked, no harm line ticked, except points 2 and 3 |
| 7 test files of the PR and beside it | 164 of 164 pass |
| The two new test files on round two's code | 48 of 71 fail, as they must |
| Typecheck | PASS |

**NOT RUN:** the full check by me; browser by me (the builder says 135 of 135); the live function; Cloudflare's own answers. GitHub's run was still going. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker has read the Hindi or Gujarati.
