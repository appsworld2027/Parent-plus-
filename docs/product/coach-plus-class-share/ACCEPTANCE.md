# One-minute class close and share kit (Coach Plus slice C) — Feature Contract

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.
Status: **AI-drafted under founder direction of 29 Nov 2026; not separately approved.** Recommended options taken (see DECISIONS_LOG.md D-C1..D-C6). Reversible.
Feature slug: `coach-plus-class-share`. Flag: shown only after attendance is saved (no new setting).

## Problem
After class a coach wants to (1) jot a quick note on the few children who most need noticing, and (2) tell the group what the class did, in about a minute, without typing paragraphs and without sending any one child's detail to the whole group.

## Journey (after "Save attendance to class")
1. Attendance is saved by the coach (existing step). The kit appears only then.
2. **Notice today** shows up to 3 children (reuse Spotlight rule: never-noted first, then longest since last recorded note) chosen from children saved present or late in this class.
3. For each, the coach taps quick observation chips (e.g. "Joined in", "Tried something new"). Taps are a coach-private observation; **Save notes** records them (per child, retry-safe).
4. **Class update**: coach may tap "Draft update". AI/template only drafts; the text is editable. If drafting fails, a plain message and an empty box remain (manual path).
5. **Preview** shows exactly what will be shared. **Share on WhatsApp** opens a `wa.me` link with that text. Coach picks the group in WhatsApp. Nothing is sent by the app.

## Acceptance criteria (observable)
| ID | Criterion |
|---|---|
| AC-01 | The kit is hidden until attendance is saved to the class; before that nothing is offered and no one is marked present by it. |
| AC-02 | The kit never writes attendance. Present/late/absent come only from the coach's save. |
| AC-03 | At most 3 children are offered, chosen by the Spotlight rule from children saved present or late in this class; absent children are not offered. Fewer than 3 shows fewer; none shows "No one to notice today". |
| AC-04 | Quick chips are fixed, short and positive/neutral; a child can have 0 to 5 chips. A child with 0 chips creates no observation. |
| AC-05 | Save notes records one private (coach-only) observation per child with chips, linked to the class; a failure for one child keeps that child's taps for retry and does not repeat children already saved. |
| AC-06 | The group update contains no child's name and no per-child observation or attendance status. It may contain the class name, date, how many children came (a count) and an optional topic line. |
| AC-07 | Update text is 1 to 500 characters; empty or 501 is refused with a plain message and no link is produced. |
| AC-08 | If the text contains any academy child's name (whole word; accents, hyphens and case ignored; name parts of 3+ letters, including shared first names; only the exact academy and class names are exempt), Share is refused and the message says to remove it. |
| AC-09 | AI/template only drafts. Text is never shared until the coach taps Share on the preview. A drafter failure shows a message and keeps the coach's own text/empty box; manual typing still works. |
| AC-10 | The WhatsApp link is `https://wa.me/?text=` plus the URL-encoded preview text (no phone number, no child data in the URL beyond the text). Unsafe characters are encoded, not interpreted. |
| AC-11 | Double tapping Share or Save notes does not record twice (button disabled while working; stable observation ids). |
| AC-12 | Another academy's children and observations are never read or written (all calls scoped to this academy). |
| AC-13 | Coach-only: the kit is inside the coach attendance screen; parents never see taps or the update from this kit. |

## Out of scope (listed, NOT built)
Parent-app delivery of the group update; real AI model call (a stand-in template drafter is behind an interface); excused status; offline queue; photos in the update; scheduling the share.

## Recommended options taken
See DECISIONS_LOG.md. Test evidence: `docs/product/coach-plus-class-share/SCENARIOS.csv` (only executed rows are PASS).
