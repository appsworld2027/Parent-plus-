# Feature Contract: Coach Wave 4 / V6 growth and business rules (lane L6)

AI-drafted 5 Dec 2026 under the founder's fast-track directive; **not separately approved**. Plan: `docs/product/coach-build/wave-4-business-rules.md` and `V4-ROADMAP-WITH-GATES.md` section 2 (phase V6, gate G6). Lane L6 session P41. UI reference: prototype v4. Scenario specs: `testing/v4/scenarios/S-03..S-12, S-16, S-36, S-40`.

## Options and recommendation (reversible; PROVISIONAL, logged for the founder in the A13 Decision block)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| D-hold: how long a seat is held after Accept | 24 h, 48 h, 72 h | **48 h** (pack rule S-09). One hold per request; the database refuses a second accept for the last seat. |
| D-trial-expiry: when an unanswered proposed time expires | 3, 7, 14 days | **7 days**, then status Expired (final). |
| D-capacity: batch size limit | none, optional 1 to 500 | **Optional** `batches.capacity`; blank means no limit (nothing is refused). |
| D-waitlist: who is offered a freed seat | any, oldest first | **Oldest waiting family only; one open offer per batch**; decline or no reply in 48 h removes them. |
| D-roles: staff roles (S-40) | rewrite `owns_academy` for roles now; a capability matrix plus new role-aware functions | **Capability matrix** (`staff_role`, `staff_can`, 14 capabilities, four roles). Existing owner-only functions are NOT widened (high blast radius, option A rejected in the staff-roles contract). Admin and Coach screens and writes stay owner-reachable only until each function opts in. |
| D-clash: My Week warnings | cross-academy only, add private lesson and travel | Add private-lesson overlap and a 30 minute travel rule between different venues. |
| D-rental: venue rental end warning | none, 30, 45 days | **45 days** (S-36), also warns after the end date. |

## Criteria
| ID | Then | Scenario | Tests |
|---|---|---|---|
| BR-01 | Accept holds one seat for 48 h; two accepts for the last seat: one wins, the other is refused and told to offer another time; expiry or decline returns the seat | S-09 | `testing/v4/db/l6/trial-seats.test.ts`, `testing/v4/unit/l6/trial-seats-rules.test.ts` |
| BR-02 | A proposed time with no reply expires after 7 days; declined, enrolled and expired are final and every action on them is refused | S-10 | same |
| BR-03 | Enrolling a child named like an enrolled child without a matching phone is refused; never merged by name; enrolling twice creates one enrolment; a full batch refuses enrolment after the hold lapsed | S-11 | same |
| BR-04 | Waitlist offer goes to the oldest waiting family, one at a time; decline or 48 h silence removes them; a late reply is refused | S-12 | same |
| BR-05 | Four roles Owner, Admin, Coach, Assistant: every capability allowed or denied per `src/staff/roles.ts`, identical in the database; the assistant can only take first-time attendance; only the owner grants or removes Admins and Coaches (D-04, founder-approved 5 Dec 2026; candidate `202612051560_staff_owner_only.sql`); an Admin can open "Staff and roles" (menu subtitle "Only the owner manages staff"), which shows only "Only the owner manages staff." with no staff list, add or remove (matches prototype v4; `src/ui/StaffView.tsx`); coach and assistant grant nothing; strangers get nothing | S-40 | `testing/v4/db/l6/staff-roles.test.ts`, `tests/staff-assistant-*.test.ts` |
| BR-06 | Rental ending within 45 days warns (44 and 45 yes, 46 no; past end says ended); only the owner saves it | S-36 | `testing/v4/unit/l6/venue-and-week.test.ts`, `testing/v4/db/l6/venue-rental.test.ts` |
| BR-07 | My Week flags a private lesson overlapping a batch and venues under 30 minutes apart (30 is fine); no child or fee text | S-16 | `venue-and-week.test.ts` |
| BR-08 | Quick start once, unreadable photo, unapproved Class Page, page text screening | S-03, S-04, S-07, S-08 | `testing/v4/unit/l6/growth-scenarios.test.ts` |

## Known gaps (honest status)
- S-03 duplicate first names are silently merged by `parseChildNames` (spec: warn, keep both). Owner: shell lane P31 (`src/quickstart`); test is `blocked(P31)`.
- The hosted database and the seat-hold UI (hold countdown, Expired badge actions) are not wired until the candidates 1500/1510/1520 are applied; the card already understands the Expired status.
- Roles: Admin and Coach have no screens yet; matrix enforced only in new functions.
- Browser legs (screenshots against prototype v4, e2e) are NOT RUN in this assignment.
