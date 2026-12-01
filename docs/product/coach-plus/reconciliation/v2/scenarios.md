> Review evidence from one read-only agent, 30 Nov 2026 (baseline v2). A snapshot, not a decision: see [README](README.md) for what was applied. Findings are from reading unless it says executed.

# Coach Plus scenario audit (read-only, 30 Nov 2026)

Read: 68 SCENARIOS.csv, 2554 rows (printed in compact form: id, status, steps, expected_result; repeated generic text printed once and back-referenced; other columns checked by script only, and preconditions/input only sampled). All 56 ACCEPTANCE.md, FOUNDER_TEST_SCRIPT.md, BASELINE.json, all journey and view sources in prototype/src (0.css not read), PROTOTYPE_TRACE.md, both scripts, the test-matrix header. No tests were run. The built HTML was not compared with src.

"Aligned" means no conflict was found. It includes infrastructure, security, accessibility and extra capabilities the prototype does not show. It does not mean the prototype behaviour is covered.

Format: the CSVs use `test_id,...,status,...` (14 columns as in testing/test-matrix.xlsx, sheet Test Matrix). scripts/scenario-workbook.py accepts only PASS/FAIL/BLOCKED/NOT RUN/NOT APPLICABLE, so "mark_superseded" is encoded as NOT APPLICABLE plus a SUPERSEDED note. In scenario_changes.json, `prototype_evidence` is metadata, not a CSV column. scripts/check-feature-docs.mjs checks only ticked backlog slugs for CSV, workbook and a `<!-- feature:slug -->` marker; it does not check content. Workbooks need regenerating after applying.

## Per folder

| Folder | Rows read | Aligned (no conflict found) | Conflict | Superseded | Parent-only |
|---|---|---|---|---|---|
| academy-reports | 7 | 7 | 0 | 0 | 0 |
| account-export-closure | 10 | 10 | 0 | 0 | 0 |
| attendance-correction | 42 | 42 | 0 | 0 | 0 |
| attendance-patterns | 41 | 35 | 6 | 0 | 0 |
| cancel-reason | 39 | 38 | 0 | 1 | 0 |
| checkins-reports-settings | 20 | 0 | 0 | 20 | 0 |
| child-card | 45 | 36 | 9 | 0 | 0 |
| child-progress-timeline | 34 | 0 | 0 | 0 | 34 |
| class-announcements | 45 | 45 | 0 | 0 | 0 |
| class-instructor | 34 | 34 | 0 | 0 | 0 |
| class-reminders | 36 | 36 | 0 | 0 | 0 |
| coach-needs-you | 38 | 38 | 0 | 0 | 0 |
| coach-plus-class-share | 93 | 81 | 12 | 0 | 0 |
| coach-plus-coach-page | 82 | 79 | 3 | 0 | 0 |
| coach-plus-restyle | 8 | 8 | 0 | 0 | 0 |
| coach-plus-week-fees-unwell | 95 | 92 | 3 | 0 | 0 |
| coach-spotlight | 56 | 56 | 0 | 0 | 0 |
| core-academy-onboarding | 32 | 32 | 0 | 0 | 0 |
| core-class-media | 35 | 35 | 0 | 0 | 0 |
| core-classes-attendance | 41 | 41 | 0 | 0 | 0 |
| core-feedback-observations | 34 | 34 | 0 | 0 | 0 |
| core-fees | 45 | 45 | 0 | 0 | 0 |
| core-parent-identity | 35 | 35 | 0 | 0 | 0 |
| core-parent-workspace | 32 | 0 | 0 | 0 | 32 |
| core-profile-photos | 27 | 27 | 0 | 0 | 0 |
| core-roster-scan | 40 | 40 | 0 | 0 | 0 |
| core-roster | 53 | 53 | 0 | 0 | 0 |
| core-shell-diagnostics | 22 | 22 | 0 | 0 | 0 |
| core-whatsapp-share | 32 | 32 | 0 | 0 | 0 |
| end-of-day-queue | 31 | 31 | 0 | 0 | 0 |
| excused-attendance | 36 | 36 | 0 | 0 | 0 |
| fee-receipts | 38 | 38 | 0 | 0 | 0 |
| fee-reminders | 35 | 29 | 6 | 0 | 0 |
| followups | 11 | 10 | 1 | 0 | 0 |
| holiday-calendar | 27 | 27 | 0 | 0 | 0 |
| kind-checkins | 11 | 5 | 6 | 0 | 0 |
| leave-one-batch | 35 | 35 | 0 | 0 | 0 |
| login-academy-isolation | 39 | 39 | 0 | 0 | 0 |
| login-recovery | 42 | 42 | 0 | 0 | 0 |
| login-session-stability | 36 | 36 | 0 | 0 | 0 |
| login-signin-verification | 43 | 43 | 0 | 0 | 0 |
| login-signout-change-password | 38 | 38 | 0 | 0 | 0 |
| login-signup-password-rules | 44 | 44 | 0 | 0 | 0 |
| makeup-classes | 13 | 11 | 2 | 0 | 0 |
| monthly-progress-report | 33 | 33 | 0 | 0 | 0 |
| needs-you-fees-overdue | 72 | 72 | 0 | 0 | 0 |
| parent-attendance | 34 | 0 | 0 | 0 | 34 |
| parent-messages | 16 | 16 | 0 | 0 | 0 |
| parent-notification-badge | 31 | 0 | 0 | 0 | 31 |
| parent-quick-signals | 43 | 3 | 0 | 0 | 40 |
| parent-reactions | 40 | 0 | 0 | 0 | 40 |
| pilot-polish | 16 | 13 | 3 | 0 | 0 |
| provider-listing-publish | 60 | 60 | 0 | 0 | 0 |
| provider-profile-verification | 51 | 51 | 0 | 0 | 0 |
| quick-start-safety-card | 59 | 55 | 4 | 0 | 0 |
| repeating-classes | 13 | 10 | 3 | 0 | 0 |
| restore-archived | 35 | 32 | 3 | 0 | 0 |
| safety-notes | 41 | 40 | 0 | 1 | 0 |
| schedule-changes | 50 | 50 | 0 | 0 | 0 |
| signal-attendance | 39 | 39 | 0 | 0 | 0 |
| smart-attendance-defaults | 28 | 28 | 0 | 0 | 0 |
| staff-roles | 20 | 20 | 0 | 0 | 0 |
| support-cases | 9 | 5 | 4 | 0 | 0 |
| teaching-path | 80 | 76 | 4 | 0 | 0 |
| trial-enrolment | 15 | 10 | 5 | 0 | 0 |
| trial-requests | 87 | 81 | 6 | 0 | 0 |
| venue-reschedule-history | 11 | 11 | 0 | 0 | 0 |
| web-push | 39 | 0 | 0 | 0 | 39 |
| **Total (68 files)** | 2554 | 2202 | 80 | 22 | 250 |

## Conflicts (line numbers are in prototype/src/)

| ID | Prototype evidence | Exact replacement expected_result |
|---|---|---|
| trial-requests-SC-001 | 9.business.js:2 seats; :14 trialadd | No requests: "No requested requests." Coach adds child, age, parent first name, batch and slot (all required); saved as Requested; an active duplicate for the same child, batch and slot is refused; student count unchanged |
| trial-requests-SC-003 | 9.business.js:2 seats = cap - roster - Accepted; :6 "Accept (holds a place)"; :12 A.tr | Accept holds a place: places left drops by one, accept is refused with "The last place is taken. Propose another time." when none is left; no student or enrolment is created until Enrol |
| trial-requests-X-040 | 9.business.js:2 seats = cap - roster - Accepted; :6 "Accept (holds a place)"; :12 A.tr | Accept holds a place: places left drops by one, accept is refused with "The last place is taken. Propose another time." when none is left; no student or enrolment is created until Enrol |
| trial-requests-X-002 | 9.business.js:6,12 | Coach can accept (holds a place), propose a future date and time, or decline with a reason chosen from "Batch is full", "Age does not fit", "Time not possible"; closed requests allow no action |
| trial-requests-SC-004 | 9.business.js:12; n3.grow.js:20-23 waitlist | Decline needs a listed reason, shown on the request. The waitlist is a separate list per batch, oldest first; a seat is offered to one family at a time, oldest first, only when a seat is open |
| trial-requests coach-plus-trial-waitlist-X-036 | 9.business.js:2,12 | No double booking: the second accept for the last seat is refused with "The last place is taken. Propose another time."; an accepted trial holds its place |
| trial-enrolment-SC-001 | 9.business.js:6,12 | Propose needs a future date and a time; status becomes Proposed with the new slot and "Not booked. The parent must confirm."; parent confirmation moves it to Accepted, subject to a free place |
| trial-enrolment-SC-002 | 9.business.js:12 allowed transitions | A past or empty proposal is refused; only a Requested trial can be proposed; closed requests refuse every action |
| trial-enrolment-SC-003 | n3.grow.js:20-23 | Offer seat appears only for the oldest Waiting family, only when a seat is open and no other offer is outstanding; "Declined or no reply" removes that entry so the next family can be offered |
| trial-enrolment-SC-005 | 9.business.js:13-14 | Enrol is allowed only from Accepted after "Yes, confirmed" is chosen; one action creates the child and enrolment, a next-month invoice when the batch has a fee, and a parent invitation (no access until approved); status Enrolled |
| trial-enrolment-SC-006 | 9.business.js:14 requires Accepted; n3.grow.js:22 | A waitlisted family is not enrolled directly from the waitlist; after a yes to a seat offer the coach enrols through an accepted trial or Add child |
| coach-plus-coach-page-CP-07 | n3.grow.js:8 pageBody | The shared page shows the coach/studio name, area, about text, stated activities and ages, profile-checked label, and each open batch with ages, fee, first teaching-path stage and (if the coach allows) seats open or Full; never children, parent data, documents, contacts or an exact address |
| coach-plus-coach-page-X-047 | n3.grow.js:8 pageBody | The shared page shows the coach/studio name, area, about text, stated activities and ages, profile-checked label, and each open batch with ages, fee, first teaching-path stage and (if the coach allows) seats open or Full; never children, parent data, documents, contacts or an exact address |
| coach-plus-coach-page-X-002 | n3.grow.js:8-9 | Only a coach with an approved profile can share; the page has an "Show open seats" switch, parent preview, WhatsApp share, QR poster and turn off; it shows batches with Ask for a trial or Join the waitlist |
| pilot-polish-VT-009 | n3.grow.js:16-19 visitor, vsend | From a batch on the page a visitor sends child first name, age 2 to 17 and own first name: "Ask for a trial" when seats are open (appears in Trial requests) or "Join the waitlist" when full (appears on that waitlist) |
| pilot-polish-VT-010 | n3.grow.js:19 | Blank child name, blank parent name or age outside 2 to 17 is refused; a repeated waitlist request is refused; nothing is stored |
| pilot-polish-VT-011 | n3.grow.js:19; 9.business.js:5 | Visitor requests appear in the same Trial requests queue or batch waitlist, where the coach answers them |
| quick-start-safety-card-SC-001 | n3.grow.js:2-4 quick | Quick start asks class name, type, free-text day and time, and first names one per line (or sample photo names to check); blank name, duplicate class name or no names is refused with nothing created. The prototype sets no 12-child or 22:59 limit |
| quick-start-safety-card-SC-002 | n3.grow.js:2-4 quick | Quick start asks class name, type, free-text day and time, and first names one per line (or sample photo names to check); blank name, duplicate class name or no names is refused with nothing created. The prototype sets no 12-child or 22:59 limit |
| quick-start-safety-card-SC-006 | n3.grow.js:4-6 quickdone | After Create: "Your class is ready." with next steps (capture how you teach, add safety cards, share a class info sheet, go to Today); nobody is pre-marked |
| quick-start-safety-card-SC-012 | n2.class.js:38; 6.schedule.js:21 roster line | A child with no safety card or note shows "Not provided. This does not mean there are no risks." (class roster: "Safety facts not provided"); silence is never shown as safe |
| coach-plus-class-share-SC-005 | n2.class.js:4 suggest | Offer up to 3 children saved Present or Late, longest since last class observation first (never noticed first); coach can skip one or add any other present child; absent children never offered |
| coach-plus-class-share-SC-006 | n2.class.js:4 suggest | Offer up to 3 children saved Present or Late, longest since last class observation first (never noticed first); coach can skip one or add any other present child; absent children never offered |
| coach-plus-class-share-SC-007 | n2.class.js:4 suggest | Offer up to 3 children saved Present or Late, longest since last class observation first (never noticed first); coach can skip one or add any other present child; absent children never offered |
| coach-plus-class-share-SC-012 | n2.class.js:2 LV; :13 notice step; :24 wnext | For each chosen child the coach picks one sign from the approved path (typed if none) and one level: Tried, With help or On own; optional note. A half-filled child is refused unless skipped; a child left empty creates no observation |
| coach-plus-class-share-SC-013 | n2.class.js:2 LV; :13 notice step; :24 wnext | For each chosen child the coach picks one sign from the approved path (typed if none) and one level: Tried, With help or On own; optional note. A half-filled child is refused unless skipped; a child left empty creates no observation |
| coach-plus-class-share-SC-014 | n2.class.js:2 LV; :13 notice step; :24 wnext | For each chosen child the coach picks one sign from the approved path (typed if none) and one level: Tried, With help or On own; optional note. A half-filled child is refused unless skipped; a child left empty creates no observation |
| coach-plus-class-share-SC-015 | n2.class.js:2 LV; :13 notice step; :24 wnext | For each chosen child the coach picks one sign from the approved path (typed if none) and one level: Tried, With help or On own; optional note. A half-filled child is refused unless skipped; a child left empty creates no observation |
| coach-plus-class-share-SC-016 | n2.class.js:2 LV; :13 notice step; :24 wnext | For each chosen child the coach picks one sign from the approved path (typed if none) and one level: Tried, With help or On own; optional note. A half-filled child is refused unless skipped; a child left empty creates no observation |
| coach-plus-class-share-SC-017 | n2.class.js:2 LV; :13 notice step; :24 wnext | For each chosen child the coach picks one sign from the approved path (typed if none) and one level: Tried, With help or On own; optional note. A half-filled child is refused unless skipped; a child left empty creates no observation |
| coach-plus-class-share-SC-018 | n2.class.js:28 wsave | Saved observations are coach-held records linked to child, class, date, sign, level and path version; nothing is sent by saving |
| coach-plus-class-share-SC-044 | n2.class.js:29 recapText | Group recap: batch and class date, "Today we worked on: <topics>", "Bring next time: <item>"; no child name, status or observation |
| coach-plus-class-share-SC-050 | n2.class.js:29-33 | The recap is prefilled from the tapped topics and is editable; a message for each noticed child (sign, level, note) is offered to that family only; nothing is shared until the coach taps Open |
| child-card-SC-002 | n2.class.js:46-48 obsOf, card | The card lists every observation of that month from classes the child attended, each dated with its level |
| child-card-SC-003 | n2.class.js:48-49 idea | The optional line is "One idea for home" (typed or suggested), not "Next in class"; a name of another child in it is refused; blank adds nothing |
| child-card-SC-008 | n2.class.js:48-49 idea | The optional line is "One idea for home" (typed or suggested), not "Next in class"; a name of another child in it is refused; blank adds nothing |
| child-card-SC-011 | n2.class.js:48-49 idea | The optional line is "One idea for home" (typed or suggested), not "Next in class"; a name of another child in it is refused; blank adds nothing |
| child-card-SC-016 | n2.class.js:48-49 idea | The optional line is "One idea for home" (typed or suggested), not "Next in class"; a name of another child in it is refused; blank adds nothing |
| coach-plus-child-card-X-002 | n2.class.js:48-50 | Card shows attendance, topics the class worked on while the child was there, dated observations with level and an optional home idea; coach approves, then shares to that family only; changed records cancel the approval |
| child-card-SC-004 | n2.class.js:48 thin | Under 2 observations: "Only a little was noted this month. This says nothing about how the child is doing."; with no attendance and no observation approval is refused ("There is nothing recorded to share yet.") |
| child-card-SC-006 | n2.class.js:48 thin | Under 2 observations: "Only a little was noted this month. This says nothing about how the child is doing."; with no attendance and no observation approval is refused ("There is nothing recorded to share yet.") |
| child-card-SC-007 | n2.class.js:48 thin | Under 2 observations: "Only a little was noted this month. This says nothing about how the child is doing."; with no attendance and no observation approval is refused ("There is nothing recorded to share yet.") |
| coach-plus-week-fees-unwell-UN-02 | n3.grow.js:32 V.unwell | One group message per cancelled class: "<batch> on <date> is cancelled. I will share a new time soon."; the coach sends each |
| coach-plus-week-fees-unwell-UN-05 | n3.grow.js:32 "No reason about your health is shared." | The default notice states no reason about the coach's health; the word "unwell" never appears in the family message |
| coach-plus-week-fees-unwell-MW-02 | n3.grow.js:26-27 | Any two overlapping items, including two in one workspace or an own added slot, show "Clash"; under 30 minutes between different places shows a travel warning; cancelled classes are left out of the clash check |
| restore-archived-SC-003 | 5.roster.js:11 archb; V.batch warning | Archiving a batch with future classes asks for a second tap naming enrolled children and future classes; on confirm the future classes are cancelled with reason "Batch archived", families are not told until the coach sends each notice, and past records stay; a duplicate batch name still blocks restore |
| restore-archived-SC-007 | 5.roster.js:11 archb; V.batch warning | Archiving a batch with future classes asks for a second tap naming enrolled children and future classes; on confirm the future classes are cancelled with reason "Batch archived", families are not told until the coach sends each notice, and past records stay; a duplicate batch name still blocks restore |
| restore-archived-X-026 | 5.roster.js:11 archb; V.batch warning | Archiving a batch with future classes asks for a second tap naming enrolled children and future classes; on confirm the future classes are cancelled with reason "Batch archived", families are not told until the coach sends each notice, and past records stay; a duplicate batch name still blocks restore |
| fee-reminders-SC-001 | n3.grow.js:39-40 TONE, remind | The coach chooses the tone "Gentle" or "Just the facts"; the wording is not picked by days overdue; neither threatens |
| fee-reminders-SC-002 | n3.grow.js:39-40 TONE, remind | The coach chooses the tone "Gentle" or "Just the facts"; the wording is not picked by days overdue; neither threatens |
| fee-reminders-SC-003 | n3.grow.js:39-40 TONE, remind | The coach chooses the tone "Gentle" or "Just the facts"; the wording is not picked by days overdue; neither threatens |
| fee-reminders-SC-004 | 9.business.js:35-38 reminder shown whenever bal(i)>0 | A reminder is available for any invoice with a balance (due or overdue); none for paid or voided invoices |
| fee-reminders-SC-005 | 9.business.js:35-38 reminder shown whenever bal(i)>0 | A reminder is available for any invoice with a balance (due or overdue); none for paid or voided invoices |
| fee-reminders-X-002 | n3.grow.js:39-41 | The coach picks the tone, previews it and opens one family chat; the app records only "Opened in WhatsApp, unknown if sent" |
| kind-checkins-SC-001 | n3.grow.js:43 missedTwice slice(0,2) | A child appears when the last 2 classes with a saved mark for them are both Absent (unmarked classes are not counted); 1 absence does not qualify |
| kind-checkins-SC-002 | n3.grow.js:43 missedTwice slice(0,2) | A child appears when the last 2 classes with a saved mark for them are both Absent (unmarked classes are not counted); 1 absence does not qualify |
| kind-checkins-SC-009 | n3.grow.js:43 missedTwice slice(0,2) | A child appears when the last 2 classes with a saved mark for them are both Absent (unmarked classes are not counted); 1 absence does not qualify |
| kind-checkins-SC-003 | n3.grow.js:44 | Fixed fact-only draft: "Hello, we missed <name> in the last two classes. Hope all is well. No reply needed if you are busy."; no prediction or reason |
| kind-checkins-SC-005 | n3.grow.js:44-45 | The coach opens that family's chat (WhatsApp, simulated) or dismisses; the card is shown from Today as "A kind check-in may help"; it does not require an in-app parent connection |
| kind-checkins-SC-007 | n3.grow.js:44-45 | The coach opens that family's chat (WhatsApp, simulated) or dismisses; the card is shown from Today as "A kind check-in may help"; it does not require an in-app parent connection |
| attendance-patterns-SC-001 | n3.grow.js:43,48 | Today shows "A kind check-in may help" when a child missed the last 2 recorded classes; it opens the check-in list. 1 absence shows nothing. (The 3-in-a-row alert is not in the prototype) |
| attendance-patterns-SC-002 | n3.grow.js:43,48 | Today shows "A kind check-in may help" when a child missed the last 2 recorded classes; it opens the check-in list. 1 absence shows nothing. (The 3-in-a-row alert is not in the prototype) |
| attendance-patterns-SC-003 | n3.grow.js:43,48 | Today shows "A kind check-in may help" when a child missed the last 2 recorded classes; it opens the check-in list. 1 absence shows nothing. (The 3-in-a-row alert is not in the prototype) |
| attendance-patterns-SC-004 | n3.grow.js:43,48 | Today shows "A kind check-in may help" when a child missed the last 2 recorded classes; it opens the check-in list. 1 absence shows nothing. (The 3-in-a-row alert is not in the prototype) |
| attendance-patterns-X-002 | n3.grow.js:43,48 | Today shows "A kind check-in may help" when a child missed the last 2 recorded classes; it opens the check-in list. 1 absence shows nothing. (The 3-in-a-row alert is not in the prototype) |
| attendance-patterns-X-025 | n3.grow.js:43,48 | Today shows "A kind check-in may help" when a child missed the last 2 recorded classes; it opens the check-in list. 1 absence shows nothing. (The 3-in-a-row alert is not in the prototype) |
| teaching-path-SC-001 | n1.path.js:42-53 talk, draftpath | The coach answers up to 4 questions (record, type or skip) or starts from a sample (clay, dance, karate, early phonics); a draft appears showing the coach's own words; nothing is official until approved |
| teaching-path-SC-012 | n1.path.js:42-53 talk, draftpath | The coach answers up to 4 questions (record, type or skip) or starts from a sample (clay, dance, karate, early phonics); a draft appears showing the coach's own words; nothing is official until approved |
| teaching-path-SC-002 | n1.path.js:49,51 | An empty answer needs Skip; creating a draft with no answered question is refused: "Answer at least one question, or start from a sample." |
| teaching-path-SC-013 | n1.path.js:49,51 | An empty answer needs Skip; creating a draft with no answered question is refused: "Answer at least one question, or start from a sample." |
| support-cases-SC-001 | a.admin.js:33-35 | A case has a category (Safeguarding concern, Parent complaint, Technical, Account), urgency (Urgent, Normal) and a required description; the screen says it is not an emergency service and to call 112; an urgent case whose alert fails says so and asks the coach to call |
| support-cases-SC-002 | a.admin.js:33-35 | A case has a category (Safeguarding concern, Parent complaint, Technical, Account), urgency (Urgent, Normal) and a required description; the screen says it is not an emergency service and to call 112; an urgent case whose alert fails says so and asks the coach to call |
| support-cases-SC-004 | a.admin.js:36-37 V.case, A.cs | The owner can Close, Reopen, Escalate or Record appeal, each only with a typed reason; every step is kept in the case history |
| support-cases-SC-005 | a.admin.js:32 A.prep | A problem report is prepared as a preview with emails, long numbers, known names and tokens replaced by [email], [number], [name], [token], plus a warning to check it |
| followups-SC-005 | 9.business.js:29-30 | Close only with Paid, recorded / Parent replied / No longer needed; "Paid, recorded" is refused while the linked invoice has a balance; each item has Open record |
| makeup-classes-SC-001 | 6.schedule.js:33-34 | A missed class marked eligible goes Eligible, Requested, Proposed (a real future class), Accepted, Completed (or Expired); the original attendance never changes |
| makeup-classes-SC-005 | 6.schedule.js:34 | Accept is refused if the proposed class is no longer scheduled or its last place is taken; Completed only after Accepted; original attendance unchanged |
| repeating-classes-SC-001 | 6.schedule.js:13-17 | Coach picks batch, one or more weekdays, start, end and "generate up to" date; preview lists dates and creates nothing; changing the rule requires a new preview |
| repeating-classes-SC-004 | 6.schedule.js:13-16 (no week limit) | End not after start is refused; dates run from tomorrow up to the chosen date; existing classes and holidays are left out. The prototype has no 1 to 12 week limit |
| repeating-classes-SC-005 | 6.schedule.js:13-16 (no week limit) | End not after start is refused; dates run from tomorrow up to the chosen date; existing classes and holidays are left out. The prototype has no 1 to 12 week limit |

AI-drafted contracts behind these rows are lower authority than the prototype (BASELINE.json).

## Superseded

- checkins-reports-settings SC-001..020: ReportsCard, CheckinsCard and DataRequestsCard are imported only by tests (grep). Its 19 PASS rows prove code that is not in the app. Its 2-absence trigger and message match the prototype better than the wired kind-checkins.
- cancel-reason X-031 (contradicts SC-006). safety-notes SC-012 (out-of-scope note superseded).

## Ambiguous: recorded, not changed

1. Telling families. Prototype sends nothing until the coach taps (6.schedule.js:19,21,28). The founder standing direction of 28 Nov (every coach action affecting families must reach families) and the founder feedback cited in schedule-changes may require auto-notify. Affects schedule-changes SN-01..07, cancel-reason SC-003, holiday text in added CP6.4 row.
2. needs-you-fees-overdue: explicit founder /changes (issue #42) set an Overdue section, per-student totals and exclusion of archived/ended children. The prototype (4.today.js:2-8; 9.business.js:31-34) uses an "Overdue, all months" filter, per-invoice rows and no such exclusion. Also title text "N children with overdue fees".
3. coach-needs-you and login/provider contracts were founder approved before the prototype. Differences: empty text "All caught up. Everything loaded and nothing is waiting."; stale tap opens a child list (SC-009, AC-09 locked); provider profile fields and statuses (PV-*), listing fields and "Sport" label (LP-*).
4. coach-spotlight card, attendance 3-in-a-row alert, class reminders, push, smart defaults, signal suggestions, profile photos, calculator fee helper (FP-*), monthly progress report (overlaps child card): not shown in the prototype; not removed for that reason.
5. MW-03 (cancelled class shown) versus prototype My Week hiding cancelled classes (n3.grow.js:26).
6. D-15 / assistant: assistant_save_attendance can change saved marks without a reason (ST-002 area); prototype lets only Coach/Owner correct, with reason (7.attend.js:12-14).
7. restore-archived SC-002 "reports active parent connections" versus prototype archive child turning parent access off (5.roster.js:32). Make-up eligibility is open (D-11), so MK SC-002 was left unchanged. class-announcements CA-09 7-day expiry and teaching-path limits are not in the prototype.
8. Export: prototype only records export/deletion requests (a.admin.js:28-31); the app downloads a real file (mock limit, kept). Follow-up manual add is not in the prototype.
9. Founder script row numbers 85 are duplicated although the file says numbers are unique.
10. Other rows testing narrower app shapes (e.g. repeating SC-002/003/007..010, trial-enrolment SC-004/007..009, makeup SC-003/004/006) were not rewritten; re-check them when the conflicting flow is rebuilt. Generic X rows naming the old flow (for example "apply ... send a WhatsApp reminder") were left unless their expected result contradicts the prototype.

## PASS rows with weak or missing evidence

603 PASS rows. Repo paths cited in evidence all exist (script check); existence is not proof of a run, and no run logs are linked. checkins-reports-settings PASS rows are also for unwired code.

### commit not traceable (wip, +wip, +fix, see git, blank): 266
- academy-reports (6): academy-reports-SC-001, academy-reports-SC-002, academy-reports-SC-003, academy-reports-SC-004, academy-reports-SC-005, academy-reports-SC-007
- account-export-closure (8): account-export-closure-SC-001, account-export-closure-SC-002, account-export-closure-SC-003, account-export-closure-SC-004, account-export-closure-SC-005, account-export-closure-SC-006, account-export-closure-SC-007, account-export-closure-SC-010
- cancel-reason (1): cancel-reason-SC-006
- checkins-reports-settings (19): checkins-reports-settings-SC-001, checkins-reports-settings-SC-002, checkins-reports-settings-SC-003, checkins-reports-settings-SC-004, checkins-reports-settings-SC-005, checkins-reports-settings-SC-006, checkins-reports-settings-SC-007, checkins-reports-settings-SC-008, checkins-reports-settings-SC-009, checkins-reports-settings-SC-010, checkins-reports-settings-SC-011, checkins-reports-settings-SC-012, checkins-reports-settings-SC-013, checkins-reports-settings-SC-014, checkins-reports-settings-SC-015, checkins-reports-settings-SC-016, checkins-reports-settings-SC-017, checkins-reports-settings-SC-018, checkins-reports-settings-SC-019
- child-card (15): child-card-SC-001, child-card-SC-002, child-card-SC-003, child-card-SC-004, child-card-SC-005, child-card-SC-006, child-card-SC-007, child-card-SC-008, child-card-SC-009, child-card-SC-011, child-card-SC-012, child-card-SC-013, child-card-SC-014, child-card-SC-015, child-card-SC-016
- coach-plus-coach-page (2): coach-plus-coach-page-CP-04b, coach-plus-coach-page-CP-04c
- coach-plus-week-fees-unwell (6): coach-plus-week-fees-unwell-UN-07, coach-plus-week-fees-unwell-UN-08, coach-plus-week-fees-unwell-UN-09, coach-plus-week-fees-unwell-UN-10, coach-plus-week-fees-unwell-FP-07, coach-plus-week-fees-unwell-MW-08
- followups (9): followups-SC-001, followups-SC-002, followups-SC-003, followups-SC-004, followups-SC-005, followups-SC-006, followups-SC-007, followups-SC-008, followups-SC-009
- kind-checkins (10): kind-checkins-SC-001, kind-checkins-SC-002, kind-checkins-SC-003, kind-checkins-SC-004, kind-checkins-SC-005, kind-checkins-SC-006, kind-checkins-SC-007, kind-checkins-SC-009, kind-checkins-SC-010, kind-checkins-SC-011
- makeup-classes (10): makeup-classes-SC-001, makeup-classes-SC-002, makeup-classes-SC-003, makeup-classes-SC-004, makeup-classes-SC-005, makeup-classes-SC-006, makeup-classes-SC-007, makeup-classes-SC-008, makeup-classes-SC-009, makeup-classes-SC-010
- parent-messages (12): parent-messages-SC-001, parent-messages-SC-002, parent-messages-SC-003, parent-messages-SC-004, parent-messages-SC-005, parent-messages-SC-006, parent-messages-SC-007, parent-messages-SC-008, parent-messages-SC-009, parent-messages-SC-010, parent-messages-SC-011, parent-messages-SC-015
- parent-reactions (12): parent-reactions-SC-001, parent-reactions-SC-002, parent-reactions-SC-003, parent-reactions-SC-004, parent-reactions-SC-005, parent-reactions-SC-006, parent-reactions-SC-007, parent-reactions-SC-008, parent-reactions-SC-009, parent-reactions-SC-010, parent-reactions-SC-011, parent-reactions-SC-013
- pilot-polish (14): pilot-polish-HD-001, pilot-polish-HD-002, pilot-polish-HD-003, pilot-polish-HD-004, pilot-polish-HD-005, pilot-polish-HD-006, pilot-polish-HD-007, pilot-polish-VT-009, pilot-polish-VT-010, pilot-polish-VT-011, pilot-polish-VT-012, pilot-polish-VT-013, pilot-polish-VT-014, pilot-polish-VT-015
- quick-start-safety-card (17): quick-start-safety-card-SC-001, quick-start-safety-card-SC-002, quick-start-safety-card-SC-003, quick-start-safety-card-SC-004, quick-start-safety-card-SC-005, quick-start-safety-card-SC-006, quick-start-safety-card-SC-007, quick-start-safety-card-SC-008, quick-start-safety-card-SC-009, quick-start-safety-card-SC-010, quick-start-safety-card-SC-011, quick-start-safety-card-SC-012, quick-start-safety-card-SC-013, quick-start-safety-card-SC-018, quick-start-safety-card-SC-019, quick-start-safety-card-SC-020, quick-start-safety-card-SC-021
- repeating-classes (10): repeating-classes-SC-001, repeating-classes-SC-002, repeating-classes-SC-003, repeating-classes-SC-004, repeating-classes-SC-005, repeating-classes-SC-006, repeating-classes-SC-007, repeating-classes-SC-008, repeating-classes-SC-009, repeating-classes-SC-010
- safety-notes (10): safety-notes-SC-001, safety-notes-SC-002, safety-notes-SC-003, safety-notes-SC-004, safety-notes-SC-005, safety-notes-SC-006, safety-notes-SC-007, safety-notes-SC-008, safety-notes-SC-009, safety-notes-SC-010
- signal-attendance (10): signal-attendance-SC-001, signal-attendance-SC-002, signal-attendance-SC-003, signal-attendance-SC-004, signal-attendance-SC-005, signal-attendance-SC-006, signal-attendance-SC-007, signal-attendance-SC-008, signal-attendance-SC-009, signal-attendance-SC-010
- staff-roles (18): staff-roles-ST-001, staff-roles-ST-002, staff-roles-ST-003, staff-roles-ST-004, staff-roles-ST-005, staff-roles-ST-006, staff-roles-ST-007, staff-roles-ST-008, staff-roles-ST-009, staff-roles-ST-010, staff-roles-ST-011, staff-roles-ST-012, staff-roles-ST-013, staff-roles-ST-014, staff-roles-ST-015, staff-roles-ST-016, staff-roles-ST-017, staff-roles-ST-018
- support-cases (8): support-cases-SC-001, support-cases-SC-002, support-cases-SC-003, support-cases-SC-004, support-cases-SC-005, support-cases-SC-006, support-cases-SC-007, support-cases-SC-008
- teaching-path (42): teaching-path-SC-001, teaching-path-SC-002, teaching-path-SC-003, teaching-path-SC-004, teaching-path-SC-005, teaching-path-SC-006, teaching-path-SC-007, teaching-path-SC-008, teaching-path-SC-009, teaching-path-SC-010, teaching-path-SC-011, teaching-path-SC-012, teaching-path-SC-013, teaching-path-SC-014, teaching-path-SC-015, teaching-path-SC-021, teaching-path-SC-022, teaching-path-SC-023, teaching-path-SC-024, teaching-path-SC-025, teaching-path-SC-027, teaching-path-SC-028, teaching-path-SC-029, teaching-path-SC-030, teaching-path-SC-031, teaching-path-SC-032, teaching-path-SC-033, teaching-path-SC-034, teaching-path-SC-035, teaching-path-SC-036, teaching-path-SC-037, teaching-path-SC-038, teaching-path-SC-039, teaching-path-SC-040, teaching-path-SC-041, teaching-path-SC-042, teaching-path-SC-043, teaching-path-SC-044, teaching-path-SC-100, teaching-path-SC-101, teaching-path-SC-102, teaching-path-SC-103
- trial-enrolment (11): trial-enrolment-SC-001, trial-enrolment-SC-002, trial-enrolment-SC-003, trial-enrolment-SC-004, trial-enrolment-SC-005, trial-enrolment-SC-006, trial-enrolment-SC-007, trial-enrolment-SC-008, trial-enrolment-SC-009, trial-enrolment-SC-010, trial-enrolment-SC-011
- trial-requests (8): trial-requests-SC-001, trial-requests-SC-002, trial-requests-SC-003, trial-requests-SC-004, trial-requests-SC-005, trial-requests-SC-006, trial-requests-SC-007, trial-requests-SC-008
- venue-reschedule-history (8): venue-reschedule-history-SC-001, venue-reschedule-history-SC-002, venue-reschedule-history-SC-003, venue-reschedule-history-SC-004, venue-reschedule-history-SC-005, venue-reschedule-history-SC-006, venue-reschedule-history-SC-007, venue-reschedule-history-SC-008

### expected "As in contract" with no observed result: 24
- child-card (9): child-card-SC-001, child-card-SC-002, child-card-SC-003, child-card-SC-004, child-card-SC-005, child-card-SC-006, child-card-SC-007, child-card-SC-008, child-card-SC-009
- holiday-calendar (2): holiday-calendar-SC-001, holiday-calendar-SC-002
- monthly-progress-report (2): monthly-progress-report-SC-001, monthly-progress-report-SC-002
- smart-attendance-defaults (3): smart-attendance-defaults-SC-001, smart-attendance-defaults-SC-002, smart-attendance-defaults-SC-003
- trial-requests (8): trial-requests-SC-001, trial-requests-SC-002, trial-requests-SC-003, trial-requests-SC-004, trial-requests-SC-005, trial-requests-SC-006, trial-requests-SC-007, trial-requests-SC-008

### evidence names no test file: 5
- coach-plus-class-share (1): coach-plus-class-share-SC-060 (smart-defaults, class-safety, classes e2e pass; npm run check 835 unit + 49 component · Full browser)
- coach-plus-coach-page (1): coach-plus-coach-page-CP-H1 (list_migrations + grant query on parentplus-dev; checkpoint 2026-11-29-p4-coach-page-week-fees.md)
- needs-you-fees-overdue (2): M2-41-SC-042 (Playwright full run (see CHECKPOINT)), M2-41-SC-043 (CI foundation job)
- web-push (1): web-push-SC-007 (Live smoke test against parentplus-dev function (not automated))

## 54 steps: coverage and added scenarios

"Added" lists categories newly proposed. "Conflict rows" means existing rows are re-baselined. A step with nothing added has existing folder rows (per PROTOTYPE_TRACE) and no gap identified by this review; this is a judgement per step, not a proof of full coverage. Integration, regression, performance, reliability, accessibility, concurrency and device are covered only by generic X rows where a folder has them. These folders have none, so all their steps still lack most of those categories (not added): academy-reports, account-export-closure, checkins-reports-settings, coach-plus-restyle, followups, kind-checkins, makeup-classes, parent-messages, pilot-polish, repeating-classes, staff-roles, support-cases, trial-enrolment, venue-reschedule-history.

| Step | Name | Folders (trace) | Added (NOT RUN) |
|---|---|---|---|
| CP-1.1 | Create account | login-signup-password-rules | none |
| CP-1.2 | Verify email | login-signin-verification | none |
| CP-1.3 | Create workspace | login-academy-isolation | none |
| CP-1.4 | Sign in later | login-recovery, login-session-stability | none |
| CP-2.1 | Quick start | quick-start-safety-card | none |
| CP-2.2 | Safety cards | safety-notes, quick-start-safety-card | Functional 1, Negative 1, Permissions/Privacy 1, Failure/Recovery 1 |
| CP-2.3 | Provider profile | provider-profile-verification | Functional 1, Negative 1, Failure/Recovery 1 |
| CP-2.4 | Add or import children | core-roster, core-roster-scan | none |
| CP-3.1 | Talk through four questions | teaching-path | Functional 1, Boundary 1, Failure/Recovery 1 |
| CP-3.2 | Edit and approve | teaching-path | Negative 1, Boundary 1 |
| CP-3.3 | What parents see | teaching-path | none |
| CP-4.1 | Build my Class Page | coach-plus-coach-page | Functional 1, Negative 1 |
| CP-4.2 | See it as a parent | coach-plus-coach-page, trial-requests | Functional 1, Boundary 1, Negative 1, Permissions/Privacy 1, Failure/Recovery 1 |
| CP-4.3 | Public listing rules | provider-listing-publish | Boundary 1 |
| CP-5.1 | Trial requests | trial-requests | none |
| CP-5.2 | Answer a trial | trial-requests, trial-enrolment | none |
| CP-5.3 | Enrol after the trial | trial-enrolment | Negative 1, Data integrity 1 |
| CP-5.4 | Waitlist | trial-requests, trial-enrolment | Functional 1, Negative 1, Boundary 1 |
| CP-5.5 | Connect a parent (optional) | core-parent-identity, leave-one-batch | Functional 1 |
| CP-6.1 | My Week | coach-plus-week-fees-unwell | Functional 1, Negative 1, Boundary 1, Permissions/Privacy 1 |
| CP-6.2 | Venue notes | venue-reschedule-history | Functional 1, Boundary 1 |
| CP-6.3 | Repeating classes | repeating-classes | none |
| CP-6.4 | Holidays | holiday-calendar | Functional 1, Negative 1, Boundary 1 |
| CP-7.1 | Today | coach-needs-you, coach-spotlight, end-of-day-queue | Functional 2, Permissions/Privacy 1 |
| CP-7.2 | Safety at a glance | safety-notes, quick-start-safety-card | Functional 1 |
| CP-7.3 | Attendance | core-classes-attendance, excused-attendance, attendance-correction | none |
| CP-7.4 | Topics and notice 2–3 children | coach-plus-class-share | Functional 1, Negative 1, Boundary 1, Permissions/Privacy 1, Failure/Recovery 1 |
| CP-8.1 | Share kit | coach-plus-class-share | Negative 1, Permissions/Privacy 1, Functional 1 |
| CP-8.2 | Class info sheet | coach-plus-coach-page | Functional 1, Boundary 1, Negative 1, Failure/Recovery 1, Permissions/Privacy 1 |
| CP-8.3 | Longer update, with photo consent | core-class-media | Functional 1, Negative 1, Boundary 1, Failure/Recovery 1 |
| CP-8.4 | Parent app view (optional) | parent-attendance, child-progress-timeline | none |
| CP-9.1 | Month at a glance | child-card, monthly-progress-report | Functional 1, Boundary 1, Permissions/Privacy 1, Failure/Recovery 1 |
| CP-9.2 | Check and approve a card | child-card | Functional 1, Data integrity 1 |
| CP-9.3 | When there is little to show | child-card | none |
| CP-10.1 | Monthly fees | core-fees | none |
| CP-10.2 | Record a part payment | core-fees, fee-receipts | none |
| CP-10.3 | Packs, terms, camps | coach-plus-week-fees-unwell | Functional 1, Negative 1, Boundary 1, Permissions/Privacy 1, Failure/Recovery 1 |
| CP-10.4 | Polite reminder | fee-reminders | none |
| CP-10.5 | Fee plan versions | coach-plus-week-fees-unwell | Functional 1, Negative 1, Boundary 1, Permissions/Privacy 1, Failure/Recovery 1 |
| CP-11.1 | I cannot teach today | coach-plus-week-fees-unwell | Functional 1 |
| CP-11.2 | Cancel one class | cancel-reason, schedule-changes | none |
| CP-11.3 | Reschedule | schedule-changes, venue-reschedule-history | Boundary 1, Negative 1 |
| CP-11.4 | Make-up classes | makeup-classes | Boundary 1 |
| CP-12.1 | Kind check-in | kind-checkins | none |
| CP-12.2 | Parent messages | parent-messages | Failure/Recovery 1, Functional 1 |
| CP-12.3 | Announcement | class-announcements, class-reminders, web-push | Functional 1, Negative 1, Failure/Recovery 1, Data integrity 1 |
| CP-12.4 | Follow-ups | followups | Negative 1 |
| CP-12.5 | Pause or leave | core-parent-identity, leave-one-batch | Functional 1, Negative 1, Boundary 1, Permissions/Privacy 1, Failure/Recovery 1 |
| CP-13.1 | Staff and roles | `tests/staff-assistant-*.test.ts`, `tests/component/StaffAssistant.interact.test.tsx` | Functional 1, Negative 1, Permissions/Privacy 1 |
| CP-13.2 | Reports | monthly-progress-report, academy-reports | Functional 1, Permissions/Privacy 1 |
| CP-13.3 | All batches | restore-archived, class-instructor | none |
| CP-14.1 | Support and safety cases | support-cases | Negative 1, Failure/Recovery 1 |
| CP-14.2 | Report a problem | support-cases | none |
| CP-14.3 | Settings, export, closure | login-signout-change-password, account-export-closure | Functional 1, Negative 1 |

## Founder test script rows to change

| Row | Change |
|---|---|
| 2 | Tapping opens a list of the children needing feedback (prototype); keep current text until the founder-approved AC-09 question is settled |
| 14 | Replace 3-absence alert with: 2 recorded absences show "A kind check-in may help"; one absence shows nothing (or label 14 as an extra not in the prototype) |
| 21 | Choose Gentle or Just the facts; a due invoice with a balance (Chirag) also has a reminder; paid has none |
| 31 | After Create show next-step list, not attendance; remove 4pm and "no card" expectations; a child without a card shows "Not provided. This does not mean there are no risks." |
| 35 | Archiving a batch with future classes: confirm, classes cancelled "Batch archived", families told only when notice sent |
| 80 | Page lists batches, seats or Full, fee, first stage, trial/waitlist buttons, QR and Show open seats |
| 81 | Message "<batch> on <date> is cancelled. I will share a new time soon." with no health reason; My Week adds own slot, clash and travel warning |
| 83 | "One idea for home", all month observations with level, Approve then share; change a mark and see approval removed |
| 84 | Add age and slot; Accept holds a place and last-seat accept is refused; decline needs a reason; separate waitlist |
| 85 (trial enrolment) | Renumber to a new unused number; Propose sets Proposed; offer only oldest waiting with open seat; enrol only from Accepted with "Yes, confirmed"; creates invoice and invitation |
| 85 (share kit) | Topics, then up to 3 children with sign and level (not Joined in chips); recap "Today we worked on ... Bring next time"; one family chat per noticed child |
| 86 | Weekdays and "up to" date; preview again after any change; remove 1 to 12 weeks expectation |
| 87 | Eligible, Requested, Proposed existing class, Accepted (full class refused), Completed |
| 89 | Three outcomes; Paid, recorded refused while balance remains |
| 91 | 2 absences; fixed "No reply needed if you are busy" text; family chat; one absence shows nothing |
| 94 | Prototype categories, 112 notice, reason for close/reopen/escalate/appeal; report redacts and previews |
| 96 | Visitor gives child name, age, own name on a batch; request appears in Trial requests or waitlist |
| 97, 98, 99 | Mark superseded (already "NOT IN THE APP"); keep the numbers |
| 17, 38 | No change until ambiguity 1 is decided |
| new | Steps with no founder row ("-" in the trace) need rows when next touched, including 8.3, 10.3, 10.5, 12.3, 12.5, 13.1 |
