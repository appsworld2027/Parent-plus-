# Feature Contract: Coach Plus V3, Families and the parent receive path

AI-drafted under the founder's 5 Dec 2026 directive; **not separately approved**. Plan: `docs/product/coach-build/V4-ROADMAP-WITH-GATES.md` (V3, gate G3), lane L3. Slug: `coach-w1-families`. Prototype v4 views: `families`, `invite`, `pview`. Scenarios: S-13, S-14, S-41.

## Provisional decisions (reversible; recorded, not asked)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Held updates are the existing `parent_feedback_handoffs` rows in state `awaiting_parent_link` | (a) a new held table; (b) reuse handoffs | (b): one source of truth; a new state `expired` and a trigger enforce the 30-day rule |
| Held update meets day 30 | (a) delete it; (b) keep it for the coach only | (b): the row is kept as `expired` (coach history); the parent never sees it. Delete (the V4_DELTA recommendation) can follow with the purge job in wave 6 |
| Who ends access when a child leaves | (a) a scheduled job; (b) rules in every read plus a sweep when anyone opens a family screen | (b): `pg_cron` is not installed; reads of feedback stop at once, other parent reads stop at the next sweep (see residual risk) |
| Restore after leaving | (a) re-enable the old link; (b) new invitation and approval | (b) (S-41): a trigger ends the link before an ended enrolment is restored |
| Invite text | include the child's first name; or none | none: coach, class and code only (S-13: no child content) |
| Ring on Today | built here or by the shell lane | `FamiliesScreen` is built here; the menu row and the Today ring are requested from L1 |

## Acceptance list (each has a test)
| ID | Criterion | Test |
|---|---|---|
| FM-01 | An invite message holds no child name or content; the share sheet uses it | `testing/v4/unit/families/families.test.ts` (S-13) |
| FM-02 | A claim for the wrong child can be rejected; the claimant sees nothing; the real family is unaffected | `testing/v4/db/families-database.test.ts` (S-13) |
| FM-03 | A parent cannot read another family's child, updates or the coach's families list | same file (S-13) |
| FM-04 | An update for an unconnected family is held, counted for the coach, and delivered on connect inside 30 days | same file (S-14) |
| FM-05 | Exactly day 30, day 31 and later: expired, never delivered; two updates keep order; one expired and one fresh deliver only the fresh one | same file (S-14) |
| FM-06 | After disconnect nothing is delivered; reconnect does not revive old or newer-held updates | same file (S-14) |
| FM-07 | The coach's families list returns status, ids and counts only | same file (S-13) |
| FM-08 | A child whose enrolments have all ended loses parent feedback access at once; history is kept | same file (S-41) |
| FM-09 | Restoring the enrolment (before or after a sweep) does not re-enable the parent; a new invite and approval are needed | same file (S-41) |
| FM-10 | A future end date keeps access | same file (S-41) |
| FM-11 | The Families screen shows the ring, held line, not-connected list; loading, error with retry and empty states | `tests/component/FamiliesScreen.test.tsx` |
| FM-12 | "What this parent sees": nothing when not connected, only this child's updates when connected | `families.test.ts` (rule); screen not built yet |

## Out of this first slice (next PRs, same slug)
Invite screen wiring from a Families row (V4 `invite`), disconnect confirm with held-update wording, the `pview` screen, parent inbox minimum (schedule, receipts), push delivery on connect using the `NotificationPayload` contract (coordinate with P38), two-device browser run, screenshots against v4.

## Residual risk (C9)
- `parent_attendance` and quick-signal reads check `active` only; for a child who left they stop at the next sweep (parent opens the app, coach opens Families). A direct API call in that gap can still read attendance. Mitigation: wave 6 scheduled sweep; recorded here.
- `student_has_left` treats "no enrolment at all" as not left, so a parent link made before any enrolment is unaffected.
- SECURITY DEFINER review: new functions set `search_path=''`, are granted to `authenticated` only where listed, check `owns_academy` (coach) or link ownership (parent), and never return child content.
