# PR #965, first opening fetches only what the first screen needs: what came after P427

**Verdict: MERGE on 4cb0501dd4d9b447c1f722ff3b2b8350159e6f98.** Reviewer P446, 29 Dec 2026, wrote none of it. Judged: only what differs from 86210027d (P427: MERGE), apart from merges. Fictional data, robot only.

**Nothing else changed.** Three commits since then: two merges of `pilot/development` (git's own remerge shows no hand-made change in either) and 198c4c668, which touches two test files only. The letters file is byte for byte the one P427 had; no app code differs.

| Check | Result |
|---|---|
| `parts.spec.ts` and `parent-shared-picture.spec.ts`, whole files | PASS, 42 of 42 |
| Letters, one file against the phone app's five: 721 characters, none missing or added; largest difference in width of any character 0; line heights equal; kerning there | PASS, all five weights |
| Drawn side by side at 25 points, looked at by eye | PASS, all five weights look the same (`letters-965.png`) |
| The new letters test with a wrong file in place (one weight that says it is five) | fails, as it should: "width of 500" |

**The changed tests are not weaker.**
- Letters: before, five files had loaded. Now exactly one file is loaded once, and each weight is measured, width and ink, against the phone app's file, and must be wider and darker than the one before.
- Shared picture: before, five requests after the picture. Now exactly one after the picture, answered with 200, with no other behind it once the card is drawn, also after a reload.

**Findings: none.**

**GitHub checks on this head, 29 Dec:** fast-tests 1 to 3, workspace-concurrency, contract-lock, guard, lab, validate: success. `plan` and branch-policy had not ended. The PR is a draft, so the full round (browser parts, app builds) is NOT RUN on this head and must be green before the merge.

**NOT RUN:** the seconds of a first opening, the full suite, Safari, a real phone. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.**
