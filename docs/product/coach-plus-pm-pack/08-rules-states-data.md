# 08 Business rules, state models and data model

## 1. State models (allowed transitions only; everything else is refused)
| Object | States and transitions |
|---|---|
| Enrolment | Pending, Trial, Active, Paused, Transferred, Exited. Active to Paused to Active; Active to Transferred (end date set, new enrolment starts); Active or Paused to Exited (end date, not before start, not before last recorded attendance) |
| Class | Scheduled to Cancelled (reason; no attendance may exist) to Scheduled (restore, no duplicate); Scheduled to Completed (attendance saved); reschedule keeps same record and stores old time |
| Attendance | Unmarked to Present, Late, Absent, Excused; saved once; later changes are corrections with reason and history |
| Update | Draft, Scheduled, Published, Failed, Removed; Failed to Published by one retry (rechecks consent, enrolment, batch); Published to corrected (versions kept, recipients cannot change); Removed hides from parents |
| Voice note | Recorded, Uploaded, Transcribing, Drafted, Approved or Discarded, Expired, Failed (retry); audio deleted at Approved or Discarded or within 24 hours; text deleted within 7 days if unapproved |
| Held update | Held (up to 30 days), Delivered (on connect), Expired |
| Trial request | Requested, Proposed, Accepted (seat held 48 hours), Declined, Expired, Cancelled, Enrolled; Requested may go to any except Enrolled; Proposed to Accepted, Expired, Cancelled; Accepted to Enrolled, Expired, Cancelled |
| Waitlist | Waiting, Offered, removed; one Offered per batch |
| Parent link | Not invited, Invited, Pending approval, Approved; Approved to Not invited by disconnect; restore of child never re-approves |
| Invoice | Due, Overdue (past due date and balance), Paid (balance zero), Voided; Disputed flag; receipts append only, reversed with reason |
| UPI payment | Parent says paid (optional), Coach confirmed (creates receipt once) |
| Teaching path | Draft to Approved v(n); editing an Approved path creates a new Draft while parents keep seeing the last approved version |
| Child card | Ready to check, Approved (with signature of records), Withdrawn when records change |
| Provider profile | Draft, Submitted, Under review, Approved, Rejected, Expired, Suspended; self-approval impossible |
| Case | Open, Escalated, Appeal, Closed (reason required to move) |

## 2. Rules (numbered for reference)
1. Attendance: nobody pre-marked; only children enrolled on that date; absent children cannot be noticed or sent media.
2. Capacity: cannot enrol above capacity, cannot reduce capacity below enrolled, accepted trials and waitlist offers count as held seats.
3. Names: a child record is never merged by name; exact duplicates warn; import duplicates need an explicit choice.
4. Audience: Individual updates go to one child; batch updates go to enrolled children; recipients are shown before publish; recipients of a recorded update cannot change.
5. Consent: media needs recorded consent matching the audience (private for one child; batch-shared for group). Consent is rechecked at publish time (including scheduled) and retry.
6. Names in text: another child's name is blocked in any child's text; no child name in group text. Nicknames are not detected.
7. Safety facts: private to staff; absence of data is stated as "not provided".
8. Money: amounts are INR with up to 2 decimals; invoices are fixed once created; fee plan changes apply to later invoices only.
9. Dates: sample and product use the academy's time zone (Asia/Kolkata default); a time zone change does not move existing classes.
10. Retention: audio 24 hours; unapproved voice text 7 days; held updates 30 days; unsent drafts 7 days after session end; all other data rule open (D-27).
11. Notifications: push body constant and content-free; in-app inbox always has the record; delivery state shown honestly.
12. Teaching path: no promises about children; "when" describes the class's work.
13. Cards and reports: compare no child with another; thin data says so.
14. Staff: coach sees assigned batches only; assistant first attendance only; owner exactly one.
15. WhatsApp (outside child content): the app prepares text and opens WhatsApp; it never sends, never claims delivery.

## 3. Data model (entities and key fields)
Principle: additive tables, row-level security by academy; no child content in logs.
| Entity | Key fields | Notes |
|---|---|---|
| academy, member | name, time zone, owner; role, state, batches | every coach has one own academy and may also join others (ONB, 2.1-F1) |
| student | name, age, level, guardian name, archived, safety link | no surname required |
| enrolment | student, batch, state, from, to | drives roster on a date |
| batch | name, ages, room, venue, fee, capacity, coach, archived, bring, make-up rule | |
| class | batch, date, start, end, room, status, reason, old times, notice state | |
| attendance | class, marks per student, saved by, at, history | versions |
| observation | student, class, sign, level, note, path version, source (tap, voice) | private to coach |
| update | audience kind, recipients, text, skills, home idea, milestone, media ref, state, versions | published in app |
| held_update | update, student, expires at, delivered at | new |
| voice_note, voice_draft, voice_draft_item | academy, batch, class, duration, status, storage path, transcript, items with student or unassigned | new, private bucket `voice-notes` |
| parent_link | student, parent account, state, approved by, at | |
| consent | student, kind (private, batch), granted, at | |
| safety_card | student, contact, health, pick-up, parent agreed | coach-only table |
| invoice, receipt, fee_plan | student, batch, month, amount, credit, voided; receipt amount, date, method (incl. upi), reversed reason; plan versions | |
| payment_settings | academy, vpa, payee | new, owner-only write |
| trial_request, waitlist | child first name, age, parent first name, batch, slot, status, seat hold until | |
| teaching_path | batch, version, status, stages (name, when, acts, signs) | |
| child_card | student, month, status, signature, idea | |
| message, announcement | thread, sender, text, state; batch, text, sent, failed | |
| case | category, urgency, owner, status, history | |
| event (analytics) | name, academy hash, role, timestamp, ids only | no free text |

## 4. Integrations and boundaries
| Integration | Purpose | Rule |
|---|---|---|
| Speech-to-text provider | Voice notes | Swappable adapter; Free default; Paid disabled; no retention or training by provider; audio over TLS; key in secret store |
| Push (web, Android) | Content-free alerts | Constant body; Android needs Firebase key (parked) |
| WhatsApp | Link-out only | Class Page, info sheet, reminders, trial replies, invite; never child content |
| UPI | Payment link | Plain link; tutor confirms |
| Email | Verification and recovery | Provider email delivery to verify on hosted |
| Storage | Voice, media, evidence | Private buckets, signed URLs, deletion jobs |
