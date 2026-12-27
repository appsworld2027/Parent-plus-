> **30 Nov 2026:** requirement IDs map to prototype steps in [PROTOTYPE_TRACE.md](PROTOTYPE_TRACE.md). The prototype v3 adds ideas marked New; the "Now" column below is older than the code, use the trace and [GAP_TABLE.md](../../archive/product/coach-plus/GAP_TABLE.md).

> Copy exported on 28 Nov 2026 from the requirements document; app renamed to Coach Plus on 29 Nov 2026. Its "Now" column is older than the code: use PROTOTYPE_TRACE.md and reconciliation/FEATURE_RECONCILIATION.md. Where it disagrees with a higher tier, the higher tier wins. For Coach Plus slices, interviews, hand tests and waiting for contract approval do not block building (founder direction of 29 Nov, AGENTS.md): AI drafts the contract, takes the recommended option and labels it as not separately approved. Platform gates and items marked Parked are unchanged.
>
> **Order of authority:** (1) the latest founder-approved Coach Plus prototype and explicit founder decisions; (2) product requirements reconciled with that prototype; (3) business rules, architecture and technical specifications that stay compatible with it; (4) existing code, tests and workflows.

COMPLETE True False
# Coach Plus App: Detailed Requirements
Draft · 
## How the AI agent team must use this document
This is draft v0.2, the build and test contract for all 31 Coach sub-modules. It has not been independently reviewed, so cases may still be missing. The Login module tab is finalised under the founder’s delegation. Elsewhere, every new requirement (marked N, G or P) is a proposal until a founder approves it, and open choices are listed as decisions.
It draws on PRD.md and the code on main at commit 30f2f2f. No test in this document has been run: every case starts as Not run.
### Completion rules
- A feature is Done only when every specific case and every listed standard check has passed with evidence.
- Evidence means test name, commit, environment, date and result. An agent's own summary is not evidence.
- Not run, skipped, blocked and flaky never count as passed.
- Tests are written from this contract before the code. The builder cannot change them to make them pass.
- A reviewer agent, preferably on a different model, checks the work and looks for missing cases.
- A new case found anywhere is added here with a new ID. IDs are never reused.
- A standard check may be marked not applicable only with a reason the reviewer accepts.
- Agents use fictional data only and never touch production.
- If a requirement depends on an open decision, the agent stops and asks.
- A module is Done only when its features, its cross-module journeys and a real-device pass are done.
### How to read the tables
Now: E = exists in code, still to be verified. P = partly exists. N = new. G = inactive database groundwork.
Level: U = unit logic. D = database and permissions. B = browser journey with a simulated backend. S = real local services. M = manual check on a real device.
IDs: 7.2-F1-T2 means module 7, sub-module 2, feature 1, test case 2.
### Standard checks
Each feature lists the checks that apply. Each numbered item is a separate test.
| Code | Area | Cases that must be tested
| X1 | Input | (1) required field empty; (2) wrong format; (3) minimum, maximum and one beyond; (4) spaces, Indian scripts, emoji, markup-like text
| X2 | Screen states | (1) loading; (2) true empty; (3) load error with reference and retry; (4) no zero, success or all-clear while loading or failed
| X3 | Safe saving | (1) double tap saves once; (2) lost response then retry creates no duplicate; (3) failed save keeps input and claims no success
| X4 | Two devices | (1) stale edit is rejected, not silently overwritten; (2) user can reload and compare or redo
| X5 | Access | (1) signed out or expired session; (2) another academy; (3) direct API call is denied; (4) Parent or unverified account is denied coach actions
| X6 | Navigation | (1) cancel and back change nothing; (2) leaving unsaved work warns; (3) refresh or app restart shows true saved state
| X7 | Volume | (1) more than 500 and more than 1,000 rows load completely; (2) large list stays usable, with the time recorded against an agreed target
| X8 | Usability | (1) 320 px width; (2) keyboard and focus; (3) screen-reader names; (4) contrast and status not shown by colour alone
| X9 | History | (1) actor, time, old and new value recorded; (2) history cannot be edited by ordinary users
| X10 | Connection | (1) offline action is clearly refused or safely held; (2) reconnect shows true state with no silent send
## C1 Onboarding and verification
Sub-module 1.1, Login, is now specified in the Login module tab. That tab replaces the earlier 1.1 rows. The tables below cover 1.2 and 1.3 only.
| ID | Feature and required behaviour | Now | Checks
| 1.2-F1 | Provider profile. Type, name, service area, subjects, ages, delivery modes, qualifications. | N | X1 X2 X3 X4 X5 X8 X9
| 1.2-F2 | Verification. Submit private evidence; draft, submitted, under review, approved, rejected, expired, suspended. | N | X2 X3 X5 X9
| 1.3-F1 | Listing setup. Age range, venue or mode, capacity, price, trial terms, cancellation policy. | P | X1 X3 X4 X5 X9
| 1.3-F2 | Preview and publish. Only a complete, approved profile can publish. Preview is not publication. | N | X2 X3 X5 X6 X9
### C1 test cases
| Case | Scenario and expected result | Level
| 1.2-F1-T1 | Save, reopen and edit each profile field; values persist | D B
| 1.2-F1-T2 | Private fields never appear in any public or Parent response | D
| 1.2-F2-T1 | Each allowed status change works; every other change is refused | U D
| 1.2-F2-T2 | Rejected provider sees reason, corrects and resubmits; history is kept | B D
| 1.2-F2-T3 | Only an authorised reviewer can approve; coach cannot approve self | D
| 1.2-F2-T4 | Evidence file is inaccessible by guessed or expired link | S
| 1.3-F1-T1 | Capacity below current enrolment is refused unless an authorised, logged override exists | D
| 1.3-F1-T2 | Negative price, reversed age range and missing policy are rejected | U B
| 1.3-F2-T1 | Unapproved, suspended or expired provider cannot publish or stay bookable | D
| 1.3-F2-T2 | Preview creates no public record | D B
Test data: one provider in each verification status; fictional evidence files. Login test accounts are in the Login module tab.
Open decisions: D-02 who verifies providers and what evidence is needed. D-03 whether public listing is in scope. D-01 is decided: see the decision log.
## C2 Staff and roles
| ID | Feature and required behaviour | Now | Checks
| 2.1-F1 | Memberships and switching. CHANGED 21 Dec 2026 (replaces "one academy per tutor"): every coach has one own academy and may also join others. One identity can belong to several academies; each screen shows only the chosen one. (Changed for My Week on 29 Nov: see DECISIONS_LOG.md.) | G | X2 X5 X6 X8
| 2.1-F2 | Actor record. Every change stores acting user and academy. | G | X5 X9
| 2.2-F1 | Invite staff. Individual invitation: pending, accepted, expired, revoked. | G | X1 X2 X3 X5 X6 X9
| 2.2-F2 | Roles and assignment. Owner, admin, coach; coach sees only assigned batches and permitted actions. | G | X3 X4 X5 X9
| 2.3-F1 | Remove staff. Access ends on the next request; their past work remains. | G | X3 X5 X9 X10
| 2.3-F2 | Owner handover. An academy always has at least one owner. | G | X3 X4 X5 X9
| 2.3-F3 | Suspend provider. Blocks sensitive actions and opens a review and appeal path. | N | X2 X5 X9
### C2 test cases
| Case | Scenario and expected result | Level
| 2.1-F1-T1 | Switch academy: students, classes, fees, drafts and search all change; nothing carries over | D B
| 2.1-F1-T2 | A parent who is also staff keeps separate menus and data with one sign-in | S
| 2.1-F1-T3 | Existing single-owner academies migrate with record counts unchanged | D
| 2.1-F2-T1 | Each write type stores the correct actor, including a manager correcting a coach | D
| 2.2-F1-T1 | Only the intended verified email can accept | D S
| 2.2-F1-T2 | Expired, revoked or already used invitation grants nothing | D
| 2.2-F1-T3 | Inviting a current member or pending invitee creates no duplicate | D B
| 2.2-F2-T1 | Full role by action matrix: every allowed pair works and every other pair is denied | D
| 2.2-F2-T2 | Coach cannot read an unassigned child through list, search, media, export or direct link | D S
| 2.2-F2-T3 | Coach cannot raise own role or assign self to a batch | D
| 2.3-F1-T1 | Staff removed while signed in is denied on the next read, write and media request | D S
| 2.3-F1-T2 | Their unsent drafts cannot be submitted after removal; history stays attributed | D B
| 2.3-F2-T1 | Removing or demoting the last owner is refused, also when two requests race | D
| 2.3-F3-T1 | Suspended provider cannot publish, invite or message; permitted history stays readable | D
| 2.3-F3-T2 | Reinstatement restores only the intended access and logs the reason | D
Test data: two academies; owner, admin, two coaches with different batches, one coach in both academies, pending, expired, revoked and removed staff; a legacy single-owner snapshot for migration.
Open decisions: D-04 role by action matrix (required before build). D-05 access revocation time limit.
## C3 Classes and roster
| ID | Feature and required behaviour | Now | Checks
| 3.1-F1 | Create and edit batch. Name required; room and monthly fee optional; later age, instructor, capacity, policy. | P | X1 X2 X3 X4 X5 X6 X8
| 3.1-F2 | Archive and restore batch. Hidden from new work; history kept; future classes handled explicitly. | N | X3 X5 X6 X9
| 3.2-F1 | Add and edit student. Name, age, level, photo, guardian contacts. A contact is not a Parent account. | E | X1 X2 X3 X4 X5 X6 X8
| 3.2-F2 | Add to batches and search. A student can be in several batches. | E | X2 X3 X5 X7
| 3.2-F3 | Import from photo. Coach reviews every row before saving; nothing is auto-merged. | E | X1 X2 X3 X5 X6 X10
| 3.2-F4 | Leave one batch. Choose an end date; student stays in other batches; past records stay. | N | X3 X4 X5 X6 X9
| 3.2-F5 | Enrolment states. Trial, pending, active, paused, transferred, exited. | N | X2 X3 X4 X5 X9
| 3.2-F6 | Archive and restore student. Linked Parent access is handled explicitly. | P | X3 X5 X6 X9
### C3 test cases
| Case | Scenario and expected result | Level
| 3.1-F1-T1 | Name-only batch saves and opens its roster | B
| 3.1-F1-T2 | Same name with different case or spacing is blocked, including two simultaneous API requests | D B
| 3.1-F1-T3 | Fee change does not alter existing invoices | D
| 3.1-F1-T4 | Last place requested twice at once: only one succeeds | D
| 3.1-F2-T1 | Archive with students and future classes shows the impact and requires confirmation | B D
| 3.1-F2-T2 | Archived batch cannot take new students, classes or fees; restore works without duplicates | D
| 3.2-F1-T1 | Two children with the same name stay separate records and are distinguishable | D B
| 3.2-F1-T2 | Several guardian contacts save atomically; one failure saves nothing | D
| 3.2-F1-T3 | Wrong type or oversized photo is rejected; failed upload keeps the old photo | S M
| 3.2-F1-T4 | Editing contact email after Parent connection does not silently move access | D
| 3.2-F2-T1 | Adding an already enrolled child creates no duplicate | D
| 3.2-F2-T2 | Search finds students beyond the first page and handles Indian scripts | B
| 3.2-F3-T1 | Unreadable, rotated, handwritten and multi-column pages assign no guessed fields | U M
| 3.2-F3-T2 | Skipped rows are not saved; matching names need an explicit choice | B D
| 3.2-F3-T3 | Daily or monthly scan limit shows a clear message and manual entry path | D B
| 3.2-F3-T4 | Save succeeds but refresh fails: shown as saved, no re-import | B
| 3.2-F4-T1 | After end date the child is absent from new class rosters, feedback audiences, Needs you and new fees for that batch only | D B
| 3.2-F4-T2 | Attendance, feedback and fees before the end date remain unchanged | D
| 3.2-F4-T3 | End today, past and future dates follow academy time zone; invalid or earlier-than-start date is refused | U D
| 3.2-F4-T4 | End date conflicting with recorded attendance is refused or explained; rejoin keeps both periods | D
| 3.2-F5-T1 | Every allowed state change works and every other is refused | U D
| 3.2-F5-T2 | Transfer ends one enrolment and starts the other in one transaction | D
| 3.2-F6-T1 | Archive with an active or pending Parent link behaves as stated and revokes only intended access | D S
| 3.2-F6-T2 | Restore does not reactivate Parent access without approval | D
Test data: empty academy; batches that are empty, one below capacity, full and archived; siblings, same-name children, long and Indian-script names, multi-batch, ended, future, paused and archived students; 1,050 students; labelled fictional register images.
Open decisions: D-06 capacity and override rule. D-07 what happens to future classes, unpaid fees and Parent access on leave or archive.
## C4 Today dashboard
| ID | Feature and required behaviour | Now | Checks
| 4.1-F1 | Today's classes. Time, batch, roster count, instructor, venue, status; one tap to attendance. | P | X2 X5 X7 X8 X10
| 4.2-F1 | Needs you: feedback. Enrolled children with no recorded feedback in 7 days. | E | X2 X5 X7 X8
| 4.2-F2 | Needs you: overdue fees. Student count and balance; follows the repo's fee contract. | N | X2 X5 X7 X8
| 4.2-F3 | Other queues. Parent approvals, missing attendance, failed updates, trials, messages, support. | P | X2 X3 X5 X8
| 4.3-F1 | Metrics. Each number shows definition, period, freshness and source records. | P | X2 X5 X7 X8
### C4 test cases
| Case | Scenario and expected result | Level
| 4.1-F1-T1 | Classes at 23:59 and 00:00 fall on the correct academy day even when device time zone differs | U B
| 4.1-F1-T2 | Scheduled, in progress, completed, cancelled and rescheduled are distinct | B
| 4.1-F1-T3 | App left open past midnight refreshes to the new day or shows data age | B M
| 4.2-F1-T1 | Never, 8 days old and draft-only count; recorded today does not | U D
| 4.2-F1-T2 | Exactly 7 times 24 hours boundary behaves as the contract states | U
| 4.2-F1-T3 | Archived, ended and future enrolments are excluded; a multi-batch child counts once | U D
| 4.2-F1-T4 | All caught up appears only after a successful complete load | B
| 4.2-F1-T5 | Saving feedback updates the count on return to Today | B S
| 4.2-F2-T1 | Due today is not overdue; due yesterday with balance is | U D
| 4.2-F2-T2 | Test receipts and voided invoices are handled; part payment shows only the balance | D
| 4.2-F2-T3 | Two overdue invoices for one child count one student and sum both | D B
| 4.2-F2-T4 | Tap opens the fee view where every counted student can be found, including older months | B
| 4.2-F3-T1 | Each item opens its exact source record; resolved items disappear | B
| 4.2-F3-T2 | One failing queue shows its own error and does not hide or zero the others | B
| 4.2-F3-T3 | Dismissal requires a reason and is recorded | D B
| 4.3-F1-T1 | Every number equals an independent calculation from seed data | D
| 4.3-F1-T2 | No data shows no data, not 0 percent or 100 percent | U B
Test data: fixed test clock; classes around midnight; feedback aged 0, 6, 7 and 8 days; all-caught-up, nothing-enrolled and 1,000-row academies; invoices due yesterday, today and tomorrow, part-paid, voided, test-paid and older months; switches to fail or delay each read.
Open decisions: D-08 queue priority order. D-09 older-month overdue view: the current draft contract opens the current month, which T4 would fail.
## C5 Scheduling
| ID | Feature and required behaviour | Now | Checks
| 5.1-F1 | One dated class. Batch, date, start, end, room, instructor. | P | X1 X2 X3 X4 X5 X6 X8
| 5.1-F2 | Repeating schedule. Preview, then generate classes up to a set horizon, without duplicates. | N | X1 X3 X4 X5 X6 X9
| 5.1-F3 | Holidays and exceptions. Closures and one-off changes. | N | X1 X3 X5 X9
| 5.2-F1 | Cancel and restore. Reason, affected families, confirmation. | P | X3 X4 X5 X6 X9
| 5.2-F2 | Reschedule. Keeps old and new times; checks conflicts. | P | X1 X3 X4 X5 X9 X10
| 5.2-F3 | Notify and Parent calendar. Sent only after the change is saved. | N | X3 X5 X10
| 5.3-F1 | Make-up class. Eligibility, request, proposal, acceptance, completion, expiry. | N | X1 X2 X3 X4 X5 X9
### C5 test cases
| Case | Scenario and expected result | Level
| 5.1-F1-T1 | End before or equal to start is refused; overnight class follows the stated rule | U D
| 5.1-F1-T2 | Exact duplicate is refused; room, instructor or student overlap warns or blocks as decided | D B
| 5.1-F1-T3 | No enrolled student on the class date is clearly stated | B
| 5.1-F2-T1 | Weekly and multi-day rules produce exactly the previewed dates | U
| 5.1-F2-T2 | Regeneration or retry creates no duplicates | D
| 5.1-F2-T3 | Editing this, this and future, or all keeps past and attended classes unchanged | D B
| 5.1-F2-T4 | Month end, leap day, year change and a daylight-saving zone keep local time | U
| 5.1-F3-T1 | Holiday added after generation lists affected classes before any change | B D
| 5.1-F3-T2 | Removing a holiday does not silently revive manually cancelled classes | D
| 5.2-F1-T1 | Cancelled class cannot take attendance; restore returns it with no duplicate | D B
| 5.2-F1-T2 | Cancelling a class with attendance follows the stated rule and keeps history | D
| 5.2-F2-T1 | Failed reschedule leaves the original time and shows retry | B S
| 5.2-F2-T2 | Reschedule keeps one class ID with old time in history | D
| 5.2-F2-T3 | Class with attendance cannot be moved silently | D
| 5.2-F3-T1 | Each right guardian gets one notice after commit; none on failure | D S
| 5.2-F3-T2 | Duplicate events and retries send no second notice | D
| 5.2-F3-T3 | Parent calendar matches the coach's committed time | S
| 5.3-F1-T1 | Only eligible missed classes can request a make-up | U D
| 5.3-F1-T2 | Last make-up place requested twice: one succeeds | D
| 5.3-F1-T3 | Make-up never changes the original absence | D
Test data: fixed clock; past, running, future, cancelled and attended classes; overlapping room and instructor; rules across month, year and leap day; holiday set; one non-India time zone; missed classes inside and outside eligibility.
Open decisions: D-10 conflict rules and horizon. D-11 make-up policy. D-12 notification channel.
## C6 Trials
| ID | Feature and required behaviour | Now | Checks
| 6.1-F1 | Trial queue. Child, class, slot, guardian, expiry, status; filters. Needs a request source from the Parent app or coach entry. | N | X2 X5 X7 X8 X10
| 6.2-F1 | Accept or decline. Accept reserves capacity; decline records a reason. | N | X3 X4 X5 X9
| 6.2-F2 | Propose another time. Booked only after parent confirms. | N | X1 X3 X4 X5 X9
| 6.2-F3 | Expiry and cancellation. Releases capacity and informs both sides. | N | X3 X5 X9
| 6.3-F1 | Convert to enrolment. After required confirmations, creates enrolment, roster entry, fee setup and scoped access. | N | X3 X4 X5 X6 X9
### C6 test cases
| Case | Scenario and expected result | Level
| 6.1-F1-T1 | Each status appears under the correct filter with correct counts | B D
| 6.1-F1-T2 | Duplicate active request for same child, class and slot is refused | D
| 6.1-F1-T3 | Only permitted staff see guardian contact details | D
| 6.2-F1-T1 | Two requests for the final place accepted at once: exactly one succeeds | D
| 6.2-F1-T2 | Accept and parent cancel at the same moment ends in one consistent state | D
| 6.2-F1-T3 | Coach and parent see the same state and dated session | S
| 6.2-F2-T1 | Proposal alone creates no confirmed booking | D
| 6.2-F2-T2 | Parent accepting a slot that became full or past gets a clear conflict | D B
| 6.2-F3-T1 | Expiry at the exact boundary releases the place once | U D
| 6.2-F3-T2 | Every disallowed state change is refused, including acting after expiry | U D
| 6.3-F1-T1 | Conversion is all or nothing; injected failure leaves no partial enrolment | D
| 6.3-F1-T2 | Retry creates one enrolment and consumes capacity once | D
| 6.3-F1-T3 | Existing student or overlapping enrolment is detected, with no automatic name merge | D B
| 6.3-F1-T4 | Child appears in the correct roster and calendar; no access before confirmation | S
Test data: classes with 0, 1 and several places; one request in every state; requests just before and after expiry; two parents competing; an existing-student match.
Open decisions: D-13 who creates requests. D-14 expiry time, trial price and capacity hold rule. Parent-side requirements need their own contract.
## C7 Attendance
| ID | Feature and required behaviour | Now | Checks
| 7.1-F1 | Open class roster. Exactly the children enrolled on the class date; nobody is pre-marked. | E | X2 X5 X7 X8
| 7.1-F2 | Mark and save. Present, late, absent, excused; mark all present then change exceptions; save only when everyone is marked. | P | X3 X4 X5 X6 X8
| 7.1-F3 | Draft and resume. Unsent marks stay on the device and are checked against the server before resume. | E | X6 X10 X5
| 7.1-F4 | Who and when. Only assigned staff within the allowed time window. | N | X5
| 7.2-F1 | Correct a saved mark. Needs a reason; appends a new version and never overwrites history. | N | X1 X3 X4 X5 X6 X9 X10
| 7.2-F2 | View history. Old and new value, reason, person and time. | N | X2 X5 X7 X8
| 7.2-F3 | Parent timeline, notices and export. All read from the same record. | N | X2 X5 X10
### C7 test cases
| Case | Scenario and expected result | Level
| 7.1-F1-T1 | Enrolment starting or ending on the class date is included; day before start and after end excluded | D
| 7.1-F1-T2 | Archived students are excluded from new marking; existing history stays readable | D B
| 7.1-F1-T3 | Empty roster cannot be saved and explains why | B
| 7.1-F1-T4 | Same child in two batches gets independent marks | D
| 7.1-F2-T1 | Two classes of one batch on different dates stay independent | D
| 7.1-F2-T2 | One unmarked child blocks save and is identified | B
| 7.1-F2-T3 | Mark all then change one saves exactly that exception | B
| 7.1-F2-T4 | Unknown status, repeated child or outsider in a direct call saves nothing | D
| 7.1-F2-T5 | Roster changes while screen is open: save is refused until reviewed | D B
| 7.1-F2-T6 | Cancelled class refuses attendance | D B
| 7.1-F2-T7 | Excused is stored and counted separately from absent everywhere | U D B
| 7.1-F3-T1 | Restart restores the draft, clearly labelled unsent | B M
| 7.1-F3-T2 | Server changed since draft: compare, nothing auto-overwritten | B
| 7.1-F3-T3 | Draft is never visible to another account on the same device | B M
| 7.1-F4-T1 | Unassigned or removed staff are denied | D
| 7.1-F4-T2 | Window boundaries before class and after cutoff follow academy time | U D
| 7.2-F1-T1 | Absent to Present with reason keeps both versions; blank reason is refused | D B
| 7.2-F1-T2 | Correcting one child creates no history for unchanged children | D
| 7.2-F1-T3 | Connection drops mid-correction: no false success; retry gives one history entry | S B
| 7.2-F1-T4 | Two coaches correct the same mark: second sees conflict | D
| 7.2-F1-T5 | Several corrections stay in order; reverting adds a new entry | D
| 7.2-F1-T6 | History cannot be changed or deleted by direct API | D
| 7.2-F2-T1 | Records saved before this change show as original, with no invented editor or reason | D
| 7.2-F2-T2 | Totals and reports use the latest mark and count each child once | D B
| 7.2-F3-T1 | Parent sees only own child's current mark; sibling and outsider isolation holds | D S
| 7.2-F3-T2 | Material correction notifies once if policy requires | D S
| 7.2-F3-T3 | Export matches records and is limited by role | D S
Test data: fixed clock; classes past, today, future and cancelled; rosters of 0, 1, 20 and 500; enrolment boundaries; archived and multi-batch children; legacy marks without history; two coach sessions; parent with siblings and an outsider parent.
Decided (D-15): only the coach can correct attendance, at any time, with a reason and full history. Open decisions: D-16 which corrections notify parents. D-17 whether excused affects fees or make-ups.
## C8 Feedback and updates
| ID | Feature and required behaviour | Now | Checks
| 8.1-F1 | Write, draft, record, revise. Linked to batch or class and chosen children; nothing publishes automatically. | E | X1 X2 X3 X4 X5 X6 X8 X9 X10
| 8.1-F2 | Skills, milestones, home activity, templates. | N | X1 X2 X3 X5 X8
| 8.1-F3 | Publish states. Scheduled, publishing, published, failed, corrected, removed. | N | X3 X4 X5 X9 X10
| 8.2-F1 | Review audience and share. Coach sees exact recipients; each child gets only their own copy. | E | X2 X3 X5 X6 X9
| 8.2-F2 | Connect a parent. Invite verified email, parent claims a chosen child, coach approves, either can end it. | E | X1 X3 X4 X5 X9
| 8.2-F3 | WhatsApp hand-off. One recipient, editable message; never labelled sent or delivered. | E | X1 X5 X6
| 8.3-F1 | Media consent. Per child and purpose, covering everyone pictured. | E | X2 X3 X5 X9
| 8.3-F2 | Upload and attach. Private storage; checked before attach; retention rules. | P | X1 X2 X3 X5 X10
### C8 test cases
| Case | Scenario and expected result | Level
| 8.1-F1-T1 | Draft is never visible to a parent and never counts as recorded | D B
| 8.1-F1-T2 | Recorded recipients and class context cannot change; revision keeps earlier versions | D
| 8.1-F1-T3 | Individual note about one child cannot reach another through batch audience | D S
| 8.1-F2-T1 | Template text is editable; later template change leaves past updates unchanged | D B
| 8.1-F2-T2 | No score, trend or milestone is generated without coach entry | B
| 8.1-F3-T1 | Scheduled update rechecks enrolment and consent at publish time | D S
| 8.1-F3-T2 | Publish failure stays visible and retry publishes once | D S
| 8.1-F3-T3 | Correction and removal change what the parent sees and keep audit history | D S
| 8.2-F1-T1 | Preview recipients equal actual recipients exactly | D B
| 8.2-F1-T2 | Later edit does not alter an approved copy until re-shared | D
| 8.2-F1-T3 | Repeat share with unknown outcome creates no duplicate | D B
| 8.2-F2-T1 | Wrong or unverified email cannot claim | D S
| 8.2-F2-T2 | Nothing is visible while approval is pending or after rejection | D S
| 8.2-F2-T3 | Pending link for one child does not hide approved updates for a sibling or another coach | B
| 8.2-F2-T4 | Wrong-child match: disconnect revokes access at once, then correct link works | D S
| 8.2-F2-T5 | Mapping audit over seed families finds every update only under its intended child | D
| 8.2-F3-T1 | Invalid number and over-limit message are blocked | U B
| 8.2-F3-T2 | No private media link or other child's name is added automatically | U B
| 8.3-F1-T1 | Missing consent from any pictured child blocks sharing | D
| 8.3-F1-T2 | Withdrawal cancels pending shares and blocks new access, including group media | D S
| 8.3-F1-T3 | Previously issued link stops working within its stated lifetime | S
| 8.3-F2-T1 | Type, size, count limits and spoofed file type are enforced | D S
| 8.3-F2-T2 | Interrupted upload resumes or retries on the same item; a file name alone is never attached | S M
| 8.3-F2-T3 | Guessed path from another family or academy is denied | S
| 8.3-F2-T4 | Camera and file permission denial leaves a usable path on real phones | M
| 8.3-F2-T5 | Retention and deletion remove file and access as the policy states | D S
Test data: siblings; same-name children in two academies; parents who are approved, pending, rejected, disconnected, unverified and wrong-email; every consent combination; tiny synthetic photos and videos at, below and above limits, spoofed types.
Open decisions: D-18 retention period. D-19 skill and milestone list. D-20 multiple guardians per child.
## C9 Messaging
| ID | Feature and required behaviour | Now | Checks
| 9.1-F1 | Conversation. Thread per family, child enrolment and academy; send, receive, read, history. | N | X1 X2 X3 X5 X6 X7 X8 X10
| 9.1-F2 | Block, report, access end, retention. | N | X3 X5 X9
| 9.2-F1 | Announcement. Choose batch, preview recipient count, send once. | N | X1 X2 X3 X5 X6 X7 X9
| 9.2-F2 | Delivery report and retry. Partial failure is visible. | N | X2 X3 X5 X10
| 9.3-F1 | Templates and follow-up queue. Linked to records; closes only on a recorded outcome. | N | X1 X3 X5 X9
### C9 test cases
| Case | Scenario and expected result | Level
| 9.1-F1-T1 | Message persists after refresh and on a second device, in order | S M
| 9.1-F1-T2 | Queued, sent, delivered, failed and read appear only with matching evidence | U S
| 9.1-F1-T3 | Another family, unassigned staff and removed guardian cannot read or send | D
| 9.1-F1-T4 | Two children's threads never mix, including notification previews | D M
| 9.1-F2-T1 | Enrolment end blocks new messages and applies the history rule | D
| 9.1-F2-T2 | Block and report work without exposing the reporter | D B
| 9.2-F1-T1 | Recipient count equals authorised guardians, with no duplicate for siblings unless intended | D
| 9.2-F1-T2 | Recipient list changes between preview and send: sender is told | D B
| 9.2-F1-T3 | No recipient sees other families' identities | D S
| 9.2-F2-T1 | Provider outage keeps in-app record and shows failures | S
| 9.2-F2-T2 | Retry targets only failed recipients and sends no duplicates | D S
| 9.3-F1-T1 | Missing template value blocks send | U B
| 9.3-F1-T2 | Fee reminder contains only that family's details | D
| 9.3-F1-T3 | Quiet hours and preferences are respected for non-essential messages | U D
Test data: threads with 0, 1 and 1,000 messages; siblings; removed guardian; ended enrolment; fake delivery provider that can succeed, delay, fail, partly fail and repeat events. No real messages are sent.
Open decisions: D-21 channels and provider. D-22 attachments, moderation and retention.
## C10 Fees and billing
| ID | Feature and required behaviour | Now | Checks
| 10.1-F1 | Fee plan. Amount, cadence, due date, discounts, trial charge, versions and effective dates. | P | X1 X3 X4 X5 X6 X9
| 10.2-F1 | Monthly invoice and balances. Amount fixed at creation; one per enrolment per month. | E | X1 X2 X3 X4 X5 X7 X8
| 10.2-F2 | Manual receipt. Full or part payment received elsewhere. | E | X1 X3 X4 X5 X6 X9 X10
| 10.2-F3 | Reverse and void. Reason required; originals kept; a reversal is not a refund. | E | X1 X3 X4 X5 X9
| 10.2-F4 | Disputes, refunds, credit notes, receipt delivery. | N | X1 X2 X3 X5 X9
| 10.3-F1 | Payment matching. Verified transaction or approved offline reconciliation; unmatched queue. Parked: build only after founder approval. | N | X2 X3 X4 X5 X9 X10
### C10 test cases
| Case | Scenario and expected result | Level
| 10.1-F1-T1 | New plan version applies only from its effective date | D
| 10.1-F1-T2 | Discount and part-month rules round correctly in paise with no negative total | U D
| 10.2-F1-T1 | Same enrolment and month twice, including a race, creates one invoice | D
| 10.2-F1-T2 | Fee changed after review forces another review | D B
| 10.2-F1-T3 | Batch, student and month totals match an independent calculation; Indian grouping correct | U D B
| 10.2-F1-T4 | Left or future enrolment is not billed outside its period | D
| 10.2-F2-T1 | Part payment leaves correct balance; overpayment follows the stated rule | D
| 10.2-F2-T2 | Lost response, app restart and retry produce one receipt | D B M
| 10.2-F2-T3 | Zero, negative, more than 2 decimals and impossible dates are refused | U D
| 10.2-F2-T4 | Test-mode receipt never counts as collected | D
| 10.2-F3-T1 | Reversal restores balance once; second reversal is refused | D
| 10.2-F3-T2 | Void is refused while unreversed receipts exist | D
| 10.2-F4-T1 | Credit, refund and dispute states link to the original and keep totals correct | D
| 10.2-F4-T2 | Receipt is issued only for recorded collection and reaches only that family | D S
| 10.3-F1-T1 | App redirect or manual toggle alone never marks paid | D
| 10.3-F1-T2 | Forged signature is refused; duplicate, late and out-of-order callbacks count once | D S
| 10.3-F1-T3 | Unmatched and partial amounts stay in the queue until resolved with evidence | D B
| 10.3-F1-T4 | Parent and coach see the same ledger status | S
Test data: amounts in paise: smallest, typical, very large; unpaid, part-paid, paid, voided, reversed, test-paid and older-month invoices; mid-month join and leave; fake gateway events. Never real money or real payment details.
Open decisions: D-23 part-month, overpayment and discount rules. D-24 whether payment collection returns and with which provider. D-25 tax and receipt requirements, with qualified advice.
## C11 Insights, settings and safety
| ID | Feature and required behaviour | Now | Checks
| 11.1-F1 | Reports. Attendance, enrolment, collection, communication, with definitions and drill-down. | P | X1 X2 X5 X7 X8
| 11.1-F2 | Report export. Role-limited, safe file. | N | X3 X5 X7 X9
| 11.2-F1 | Profile and preferences. Academy details, schedule defaults, notifications. | N | X1 X2 X3 X4 X5 X6 X8 X9
| 11.2-F2 | Data export, deletion and closure. Verified request with tracked status. | N | X3 X5 X6 X9
| 11.2-F3 | Problem report. Technical report without student data or secrets. | E | X2 X5 X8
| 11.3-F1 | Support and safeguarding cases. Category, urgency, evidence, owner, status, closure. | N | X1 X2 X3 X5 X9 X10
| 11.3-F2 | Moderation. Suspend, review and appeal. | N | X3 X5 X9
### C11 test cases
| Case | Scenario and expected result | Level
| 11.1-F1-T1 | Each measure equals an independent calculation, across time-zone and month boundaries | D
| 11.1-F1-T2 | Drill-down records add up to the headline | D B
| 11.1-F2-T1 | Export contains only permitted rows and neutralises spreadsheet formula text | D S
| 11.2-F1-T1 | Time-zone change does not silently move existing classes or fee dates | D
| 11.2-F1-T2 | Sensitive owner action requires the owner role and re-authentication where decided | D S
| 11.2-F2-T1 | Only a verified owner can request; status persists to completion | D S
| 11.2-F2-T2 | Deletion applies retention rules and does not damage another family's or academy's records | D
| 11.2-F2-T3 | Backup restore recovers a seeded academy with matching counts | S
| 11.2-F3-T1 | Report with seeded names, emails, phones and tokens contains none of them | U B
| 11.3-F1-T1 | Case gets an ID, keeps status after restart and can reopen | D B
| 11.3-F1-T2 | Sensitive case is hidden from the reported person and unassigned staff | D
| 11.3-F1-T3 | Urgent case reaches a named human owner; failure to notify is visible | S M
| 11.3-F2-T1 | Suspension and appeal are reasoned and logged; only authorised moderators act | D
Test data: a month of known attendance, enrolment, fee and update records with expected totals written by hand; cells beginning with formula characters; one case per status; disposable academy for deletion and restore.
Open decisions: D-26 report list and formulas. D-27 retention and deletion rules, with legal review. D-28 who handles safety cases and how fast.
## Journeys across modules
Modules can pass alone and still fail together. These journeys run on real local services. They are in addition to the module test counts below.
| ID | Journey and expected result | Modules
| J1 | New coach signs up, creates academy, batch and students, schedules a class, marks attendance and records feedback; everything survives sign-out and sign-in | C1 C3 C5 C7 C8
| J2 | Parent is invited, claims one child, coach approves, only that child's update appears, disconnect removes access | C3 C8
| J3 | Child leaves one batch: rosters, Today, audiences, fees and history all agree | C3 C4 C7 C8 C10
| J4 | Class is rescheduled or cancelled: Today, attendance, Parent calendar and notices agree | C4 C5 C7 C9
| J5 | Trial request becomes enrolment, then first class, attendance and first invoice | C6 C3 C5 C7 C10
| J6 | Staff member is removed during work: every module denies further access | C2 and all
## Test data and how to build it
Extend the repo's existing generator, qa/lab/personas.mjs, instead of starting again. Its code defines a fixed random seed, 100 fictional coaches of 6 types and 900 fictional parents of 7 types. Its guide says a database test creates them through the app's own database functions. I did not run it. The module test-data notes above list what each module also needs.
| Pack | Contents | Used by
| S0 Base | Empty, solo, small and busy academies | All
| S1 Identity | Each account and recovery state; provider statuses | C1
| S2 Staff | Two academies, every role and invitation state, legacy snapshot | C2
| S3 Roster | Boundary names and dates, all enrolment states, capacity limits | C3 C4 C6
| S4 Time | Fixed clock, midnight, month, year and leap-day cases, holidays | C4 C5 C7
| S5 Family | Siblings, outsiders, every connection and consent state | C7 C8 C9
| S6 Money | Every invoice state, paise boundaries, fake gateway events | C4 C10
| S7 Volume and history | 1,050-row sets, 500-child roster, legacy records, a month of hand-checked totals | C7 C11 and X7
| S8 Failures | Switches to delay, fail, drop a response or duplicate an event; fake delivery and media files | All
### Build steps
- Write each pack's expected results from this contract, separately from app code.
- Generate records with fixed IDs and a fixed seed. Use dates relative to a fixed test clock.
- Load them through the app's functions as the correct signed-in user, so permission rules are exercised. Direct inserts are allowed only for legacy-data packs, and are labelled.
- Feed the same pack definitions to the simulated browser backend and to local Supabase, so they do not drift apart.
- Provide one command each to reset, load and verify record counts. Refuse any target that is not a disposable test environment.
- Add a sanity check to each isolation test: the allowed user sees the record before the outsider is denied.
- Break a permission rule on purpose from time to time and confirm a test fails.
Data rules: fictional names, reserved .test email addresses, synthetic images and no real phone numbers, payments or children's data. Phone numbers must be validated but never contacted. Real-inbox and device checks use dedicated test accounts that you approve.
## AI usage estimate
For all modules, the planning estimate is about 373 million tokens, with a range of 186 million to 1,118 million. These are assumptions, not measurements.
Total case count: 249 specific cases plus 1,202 standard check applications gives 1,451.
| Module | Features | Specific cases | Standard checks | Tokens, base (millions) | Cost, low / base / high (USD)
| C1 Onboarding | 13 | 61 | 213 | 71 | 20 / 41 / 122
| C2 Staff | 7 | 15 | 84 | 24 | 7 / 14 / 42
| C3 Roster | 8 | 24 | 134 | 32 | 9 / 18 / 54
| C4 Today | 5 | 17 | 73 | 20 | 6 / 11 / 34
| C5 Scheduling | 7 | 20 | 114 | 34 | 10 / 20 / 59
| C6 Trials | 5 | 14 | 65 | 25 | 7 / 14 / 43
| C7 Attendance | 7 | 27 | 87 | 31 | 9 / 18 / 53
| C8 Feedback | 8 | 26 | 132 | 28 | 8 / 16 / 48
| C9 Messaging | 5 | 14 | 83 | 29 | 8 / 16 / 49
| C10 Fees | 6 | 18 | 110 | 24 | 7 / 14 / 41
| C11 Insights and safety | 7 | 13 | 107 | 29 | 8 / 17 / 50
| Test data build |  |  |  | 26 | 8 / 15 / 45
| Total | 78 | 249 | 1,202 | 373 | 107 / 214 / 641
Rows are rounded separately, so they may not add exactly to the total.
### How the estimate is calculated
- A work unit is one new specific case, including test, code, fixes and review. A standard check counts as 0.25 because tests can be shared.
- Existing work counts for less: E 0.4, P 0.7, G 0.8, N 1.0. Add 25% for regression and independent review. Test data is a flat 40 units. Total: about 567 units.
- Assumed per unit: 5,000 new input, 40,000 cache-write, 600,000 cache-read and 12,000 output tokens.
- Model mix assumed: 70% Claude Sonnet 5.5 and 30% Claude Opus 5.5, about $0.38 per unit.
- Low is half the base. High is three times the base, for repeated fix loops.
| API price per million tokens (USD) | Input | Output | 5-minute cache write | Cache read
| Claude Sonnet 5.5 | 2 | 10 | 2.50 | 0.10
| Claude Opus 5.5 | 4 | 20 | 5 | 0.20
Source: Claude pricing, checked 26 November 2026. The estimate depends heavily on cache reuse. If cached input were billed as new input, the cost would be several times higher.
Calibrate before trusting it: build Login first, record actual tokens, cost, retries and missed cases, then recalculate every row.
### A smaller pilot scope
A solo-coach pilot covers 30 features: all 9 Login features (1.1-F1 to F9); 3.1-F1 and F2; 3.2-F1, F2, F4 and F6; 4.1-F1; 4.2-F1; 5.1-F1; 5.2-F1; 7.1-F1 to F3; 7.2-F1 and F2; 8.1-F1; 8.2-F1 to F3; 8.3-F1 and F2. It has 125 specific cases and 486 standard checks. Including half the test data build, the estimate is 144 million tokens and $82 (range $41 to $247).
Before approving it, mark any listed case that depends on excluded work, such as batch capacity, as deferred. Photo import, staff rules and the Parent timeline are excluded. If photo import stays visible in the pilot, add 3.2-F3.
## Other costs
| Item | Monthly base (USD) | When needed
| Local Supabase testing | No hosting fee; needs a machine with Docker | Development
| Supabase Free | 0; 500 MB database, pauses after a week idle | Early trials
| Supabase Pro | From 25, first project included | Recommended before real pilot data
| Second Supabase project | From 10 | To separate testing from real children's data
| Vercel Pro | 20 per paid seat | Commercial use; the free Hobby plan is for non-commercial use
A one-seat pilot on paid plans starts around $45 a month, or $55 with a second Supabase project. Extra usage and taxes are not included. An earlier founder decision was to create no more Supabase projects. I recommend revisiting it before real families join. Sources: Supabase pricing, Vercel pricing, Vercel Hobby terms in summary.
Not priced: AI subscriptions, non-Claude models used by your agent setup, Google Vision, email, messaging and payment providers, build-automation minutes, app store fees, test phones, human review time, and legal or security review. AI costs above use pay-per-use API rates, so subscription billing will differ.
## Open decisions and decision log
Decisions D-01 to D-28 are listed under their modules. Agents must not guess them. For the solo-coach pilot, D-01 and D-15 are decided; D-29 is decided for Login only. Settle D-06, D-07, D-08, D-10, D-17, D-18, D-20, D-29 for other modules, and D-30 next, plus any other decision that a chosen case depends on.
- D-29: supported phones and browsers, offline expectations, speed targets for X7 and accessibility standard.
- D-30: pilot scope.
| Decision | Answer | Decided by | Date
| Use a traceable build and test contract for all Coach modules | Taken as agreed from the request to build all modules | Founder, in chat | 26 November 2026
| D-15: only the coach can correct attendance | Decided. No one else, including parents | Founder, in chat | 26 November 2026
| D-15: correction time limit | No limit. A reason and full history are required | Claude, under founder delegation | 26 November 2026
| Login is the first module to finalise | Yes: every other module depends on knowing who is signed in. This replaces the earlier suggestion to start with attendance corrections | Founder proposed; Claude agreed | 26 November 2026
| D-01: sign-in method | Email and password only for the pilot. The PRD’s phone OTP path is deferred, avoiding an SMS provider and a change to existing accounts | Claude, under founder delegation | 26 November 2026
| Login: password and session rules | Minimum 15 characters for new passwords, no composition rules, breached passwords refused (needs Supabase Pro); no multi-factor in the pilot; password reset and change end other sessions | Claude, under founder delegation | 26 November 2026
