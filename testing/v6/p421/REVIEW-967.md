# PR #967, the right class for a recording (QA-DEF-15085), round two

**Judged: dad957526537f4f726cae956d16c21e6da556c8b**, against its base 589a0ed3f. Independent reviewer (P421), 29 Dec 2026. Wrote none of the code.

**Verdict: MERGE.** P413's finding B1 is repaired: a staff list that is not known no longer counts as "nobody else teaches here", neither for a recording nor for a class review. No blocking finding.

## What a recording is offered (Chromium; the owner has Beginners 4 to 5 PM, Asha started Intermediate at 4:40; Stop at 16:45)
| Staff list | Base | Head |
|---|---|---|
| works | Intermediate | **Beginners** |
| Home read it, then fails always | Intermediate | **Beginners** |
| Home read it, then never answers | not run | **Beginners** at once, may go on after about a second |
| never known, fails once | not run | **Beginners** |
| never known, fails always | Intermediate | **no class** ("Goes to Recordings, not linked to a class or child") |
| never known, answers after 5 s, or never | not run | **no class** after about 2 s, before that the page is loading |
| two coaches, offline after Home | Intermediate | **Beginners** |
| list never known, then offline | Intermediate | **no class**; Save keeps it on the phone |
| works alone, offline on the first day after Home | Intermediate (their own) | Intermediate (their own) |
| old: the last list says alone, Asha came since, then it fails | not run | Intermediate, as the ruling accepts |

"Not run" on the base: there the staff list is not asked for at all (0 requests in the data probe), so its state changes nothing.

Data probe, 24 cases, head: also right for another coach without a sign-out in between, for the same coach after signing out, and for another academy (all: none, never the list of the other). The app empties the memory on sign-out and on a change of coach (`AuthProvider.tsx:123, 355, 356`, read, not run in a browser).

**Class review opened without a class** (from Class history): list works: Beginners (base: Intermediate). Never known: "We couldn't load this. Your work is safe" with Try again; still failing it says so again; once the list works, Try again opens Beginners. That is the way on.

## Later (none holds the merge)
1. **Home itself still reads "not known" as "nobody"** (`src/v6/today/model.ts:129`, `new Set(rows.team?.theirs)`). List fails, Asha's class runs: Home shows the owner "CLASS IN PROGRESS, Intermediate", and Quick note from that card goes to Intermediate. The same on the base, in a file this PR does not touch, and the class is named on the card that is tapped; so it is not a fault of this PR. It is the same kind of fault, so it should be repaired with the same helper (`whoTeaches`), not with a new patch. I recommend it as the next small piece. The card after a class comes from the same lines (read, not run).
2. A late, older answer overwrites a newer list (`whoTeaches.ts:15` stores without comparing `at`). Shown in the data probe: first read slow (6 s, "alone"), second read says Asha, the first arrives, the next request fails: Intermediate again. Needs three things at once. One condition repairs it.
3. When Home reads again and only its staff list fails, Home's earlier list is lost if no class screen had read one: no class instead of the coach's own. Safe, only less helpful.

## What ran (robot)
- The PR's new and changed tests on the head: 57 of 57 and 32 of 32. The same tests on the base's code: 17 and 6 fail, as they must. The new tests that pass on the base too are the "not known" and "never another's list" ones, which a base without any list meets by itself.
- The PR's 5 browser tests on the head: pass. Mine: 14 and 3 on the head, 9 and 3 on the base, printed above.
- Probes: `pr-967-who.test.ts.txt` (put it under `tests/component/`, imports one level deeper), `pr-967-staff.spec.ts.txt`, `pr-967-review.spec.ts.txt` (under `testing/v6/`).

**NOT RUN:** the full check and all other browser tests by me (GitHub does that); two coaches one after the other in a browser; a real server with two real accounts; an academy admin who records. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.**

## Newer head: 04ba1850355af6de1055e73b91abe0baf8617749
**MERGE holds for this SHA**, provided the browser tests are green. Compared with dad957526 only two test fixtures differ (`testing/v6/classesFixture.ts`, `testing/v6/w6-support.ts`): the pretend servers now answer the staff list with an empty one, as the real server does for a coach who works alone. `src`, the database and the packages are identical. No test is weakened: a test that gives its own list, as the staff list tests and my probes do, still overrides it. Read, not run again by me. **NOT RUN by me:** the other specs on these two fixtures; P416's round over them was still running.
