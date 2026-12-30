# The joiner's status (release/train-2)

Fictional data only. `release/train-2` is the same chain as `release/train-1` without #974; no branch was pushed over. The joiner wrote none of the pieces and reviews nothing; it joined them and ran the tests below.

| Piece | Head | Independent verdict |
|---|---|---|
| #981 class-safety test over midnight | 2da152c5e | MERGE, REVIEW-981.md |
| #980 waiting picture, contains #977 | f9cb1fbd2, and 7ec1ab754 (one test waits for the video's first frame; for the reviewer of the join) | MERGE, REVIEW-980.md. Its join with #978 is void: that folder was overwritten during the run |
| #978 stay signed in | bc0504b07 | CHANGES in tests at 5e87ac4e2 (REVIEW-978.md); MERGE for the difference to bc0504b07 with the join, REVIEW-982.md |
| #968, #973 the right class | cbaf28d1f, 4dbe831ec | MERGE, REVIEW-968-973.md |
| #971 names in Gujarati, held lines | 3cc8b10a6 | MERGE, REVIEW-971.md |
| #974 lessons only from fresh facts | 4059e8452, then 28d01ec5b | **LEFT OUT.** CHANGES at 4059e8452 (REVIEW-974.md, lost words). At 28d01ec5b `offline-work.spec.ts:43` fails 2 of 8, 4 of 10 on the join, 0 of 8 on b2aff0730 just before. In the backlog (15088) |
| #972 names check on the server | 1ad399a7d | MERGE, p436/REVIEW-972.md |

## Joined by hand, for the reviewer of the join
- `src/v6/memory/rules.ts`: `toParent` and `heldForParent` are those of #971 (`inDoubt`); what #965 moved to `days.ts` stays there.
- `src/v6/students/FeedbackScreen.tsx`: the heading with the waiting pictures (#980), "no class of your own" and "not known whose" (#968), the held lines and the later loading rule (#971).
- `05-DECISIONS.md`: every row of every side. `copy-seed.json`: made by `scripts/build-copy-seed.mjs`.
- `tests/component/V66WaitingPicture.interact.test.tsx`: its pretend list now says who teaches (`theirs: []`), because Feedback asks for it since #968. No expectation changed.
- `testing/v6/p429/*.probe.test.*` are kept as `.txt`: written against an older model, they stopped the typecheck.

## Runs on release/train-2
| What | Result |
|---|---|
| GitHub's draft run 52630586257 on d9bf11c22: types, every unit, database and component test, touched-screens 1 to 13, baseline and prototype trace | PASS, none failed |
| Here: typecheck; unit shards 1 and 2 | PASS, 10,476 |
| Here, the shared sign-in: every offline file and look-signout | PASS, 77 |
| Here: unit shard 3, every component test | PASS, 5,422 (2 expected fails) and 3,547 |
| The first full run, 52643041130 on df5f35d73 | FAILED, two admin tests of `students-roles.spec.ts`: they expected the rule from before #968 (the same on cbaf28d1f alone). They follow it now |
| `AuthProvider.otherTabs.test.tsx`, unsteady (T1 of REVIEW-982) | repaired: 18 of 30 runs failed before, 0 of 40 after |
| **Full run 52648127842 on 415a294b8** | **PASS, `ready-to-merge` success** |

**Merged:** #982 at 415a294b8 into `pilot/development` as 4aa5b9c74, 30 Dec 2026, 01:03 UTC, on the independent MERGE for that head. Then `pilot/development` into `release/pilot-2` (#979): its tree was the reviewed one, c2951bfe2, to the letter; after that only papers.

## Runs by the joiner on release/train-1 (the same with #974)
| What | Result |
|---|---|
| Typecheck; every `check:*` | PASS |
| Unit tests in 3 shards | PASS, 15,897 (2 expected fails) |
| Component tests | 3,543 of 3,546 at first: two failed because #978's new head was joined during the run, one is the pretend list above; all three PASS after it |
| Probes of P449 and P452 for held lines, joined head against 3cc8b10a6 alone | the same answers in all 23 |
| Browser: feedback, feedback-stays, check-step, old-facts, letters-late (the last two belong to #974) | 131 of 133; two ran over time at load 27, PASS 3 of 3 each alone |
| Browser: today, academy-today, record-ways, seen-offline, shr1, parent-shared-picture, leaving | 194 of 197; three picture comparisons 5 px off at load 21 (the known spacing in the first second), PASS alone |
| Browser, #978 with #980: stay-signed-in, two-tabs, look-signout, settings, access, check-step | PASS, 102 |
| The same with the shared sign-in: every offline file, look-signout, stay-signed-in | PASS, 88 |
| `waiting-picture-joined.probe.ts.txt`, P1 to P3, shared sign-in | PASS. The first try failed: the pretend server gave the second coach the first one's key, which #978 now rightly refuses. The key names its coach here, as a real one does |

NOT RUN here: the earlier browser tests (`e2e/`), the rest of the V6 browser tests, the builds for web and Android (GitHub's full run has them); a real phone; anything hosted. The SQL of #972 is applied to no hosted database by the joiner.
