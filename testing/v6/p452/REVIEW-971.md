# Independent review of the repair on PR #971 (P452, 29 Dec 2026)

**Verdict: MERGE** for what is in head `3cc8b10a68abb00ab13c5f1eb7355ddfb40f78ac` (judged: `06aa30d01..3cc8b10a6`). No blocking finding; B1 and B2 of P449 are repaired. **GitHub cannot merge this head as it stands:** since #965, `src/v6/memory/rules.ts` conflicts with `pilot/development`. The joined head is a new one and needs a look at that file.

**The join, please watch:** #965 moved functions of rules.ts to `days.ts`. `toParent` must stay the one of this PR (`inDoubt`, with `heldForParent`); taking pilot's side there opens the wrong-child gap again. Tests that must be run after it: `v66-memory-rules`, `v66-names-*`, `v6-from-review`, `v6-feedback-opening`, and the first-load weight.

## B1 and B2: PASS
- P449's screen probes on this head: kept draft with its held and harm lines through the tab, from the child's page, from the review again, cleared, sent and opened from the review again, after own words, in Quick. In Voice: the harm line, and a sentence that lines wait under Type.
- In the browser: Home and the Feedback tab, Preview and Edit, After class, app started again, 320 and 390 wide with large text and 16 lines. (P449's old reload probe shows 0 and 0 only because its pretend server forgets the review; with the review still there both show.)

## formStore.ts: PASS
- 6,000 random runs of 14 steps (three children, two reviews each, add, type, Quick, clear, turn, group, tab, child's page, restart, send): a review's words under another child **0**; the coach's own words lost **0**. With the new guard (`given`) put back to the old rule the same runs find 1,332 wrong ones, and 3 of the builder's own screen tests fail: the guard works and is tested.
- Another coach on the phone: empty form, no line known.
- **Same id, edited later:** a harm line cannot disappear. The filter lets every harm line through before it looks at the ids. Tried: a line added, then changed in the review to one about harm under the same id: it is shown as "Only for you". What stays hidden is a harmless line changed after it was added, or one with harm in words the safety list does not know (already on P449's list).

## Lines later than 2.5 s
**Yes, a message can be sent before a harm line was shown.** Browser: app started again, review not answered yet: the draft stands with Preview, 0 held, 0 harm and no word that lines are still being read; it was approved and sent. The same screen when the read fails. Not blocking: nothing about harm goes to a parent, the line stays in the class record, and opening from the review shows it again also after sending; when the answer comes, the lines appear. First on the list below.

## The join with pilot in this head: PASS
Both sides' rows stand in 05-DECISIONS.md; compared with pilot a47e5a9bf that file only gains the row of this PR. `FeedbackScreen.tsx` was not changed on pilot in between; nothing lost.

## Later list
1. One sentence while the review's lines are not read yet, or could not be read ("We could not check your review for lines kept back").
2. An untouched draft gives way when another child is opened from the review (as before). Tapping the first child then shows an empty message without its held and harm lines, until it is opened from the review.
3. Two reviews of one child: only the lines of one follow the form through the tab. After own words were sent, the lines are there from the review, not through the tab.
4. A line added and then taken out by hand is not offered again.
5. With own words waiting for one child, opening another child's review with only held lines makes the tab open there; the waiting words come at a tap on their child.
6. After a line was added and later changed in the review, the message keeps the old words without a hint.

## Checks on 3cc8b10a6
| Check | Result |
|---|---|
| typecheck | PASS |
| unit tests near the change (names, memory, harm, review, forms, classes, gates, documents) | PASS, 3,569 |
| component tests near it | PASS, 600 in 65 files |
| `testing/v6/feedback.spec.ts` | PASS, all 73, not in one run: first run 9 failed on time with the machine at load 40; 8 passed in the second, the last in the third |
| tests skipped or weakened | none; tests only added |
| GitHub draft run 52592347713 and the other checks | PASS: fast tests 1 to 3, touched screens 1 to 11, workspace, contract lock, protected paths, lab, branch policy. None failed. `ready-to-merge` skipped, as on every draft |

NOT RUN: the other browser tests here, the full GitHub run, the joined head, a real slow network, phone, coach, live server.

Probes: `screen-probe.test.tsx.txt`, `browser-slow-lines.ts.txt` (a test to put behind feedback.spec.ts). The random runs are described above, not kept.
