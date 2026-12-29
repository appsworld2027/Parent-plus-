# Review of PR #968 by P431 (independent), 29 Dec 2026

**Interim: CHANGES on `1f99367123d876486373d3bfe495b259148197b9`.** The verdict proper follows on the final head that P423 names. Parent for comparison: `04ba1850355af6de1055e73b91abe0baf8617749` (#967, not judged here).

Tests written from the requirement: `testing/v6/p431/feedback-own-class.review.ts` (13 cases, fictional data, browser). To run, copy it to `feedback-own-class.spec.ts`; the other name keeps it out of the normal suite.

| Result | Cases |
|---|---|
| Head | 10 PASS; FAIL: R8, R12, R13 |
| Parent | 3 PASS (R9, R11, R12); 10 FAIL |

## Proposed as blocking
**F1 (R8), an administrator starts with another coach's class.** The page opens on "Advanced · today", the class another coach has just started, ready to write to its families. The database lets only the owner read the staff list and gives everybody else only their own line (`academy_staff_read`, `supabase/candidates/202612051510_staff_roles_matrix.sql:23`). An administrator therefore gets an answer without coaches, `loadTeam` makes it "nobody else teaches", and `classFor` takes every class as their own. That is "not known" read as "nobody". Old fault (the parent fails too), but it is the very rule of this PR. After class already asks for the role (`AfterClass.tsx:42`). Wanted: no class by itself, and the way through the child, which works (R11 PASS).

**F2 (R12), a recording is lost. New in this PR: the parent passes.** Steps: To parents, Voice, record, the connection goes, Stop ("Your recording waits here"); meanwhile another coach takes on the class; the connection is back. The list is read again, "No class of your own yet" replaces the page, and the recording, which is only in memory, is gone without a word and without the coach having left. Typed words are safe (R4 PASS). Rare, but it is lost words. Wanted: while a recording runs or waits, the class it was made in stays on the page.

## Later list
- **R13, old, same cause:** with two own classes, the second one beginning meanwhile also takes the page away from a waiting recording (the parent fails too). A repair of F2 that keeps the class while the page stands would cover it.

## Holds
Own class without a date before another coach's running class (R1); no own class, next step and return (R2); a staff list that never answers ends in "Try again" (R3); a handover while typing, words found again through the child (R4) and never under the other class (R5); connection lost with the page open (R6); child in two classes, Preview and Edit (R7); invited coach with and without the list (R9); not known, child in two classes (R10).

## NOT RUN
Typecheck, unit, component and `feedback.spec.ts` on this head (kept for the final head); a switch between two academies (read in the code only: both memories are kept per academy); a real server; phone-tested; coach-tested.
