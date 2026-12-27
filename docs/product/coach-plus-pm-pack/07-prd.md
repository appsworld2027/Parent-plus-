# 07 Product requirements: Coach Plus v4

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Status: draft for founder review, 4 Dec 2026. Extends `PRD.md` (sections 6 and 6A) and does not replace its IDs. Detailed per-feature test contracts for existing features stay in `docs/product/coach-plus/REQUIREMENTS.md` (IDs like 7.1-F1, checks X1 to X10). This PRD adds the v4 direction, makes decisions explicit, and gives acceptance criteria for the new and changed features.

## 1. Purpose, principles, scope
**Purpose.** Let a home or small-studio coach run classes and share each child's progress with that child's family in about a minute per class, inside a secure place.
**Principles.** Section 4 of `01-vision-strategy.md` (speak not type; tutor approves; quiet; one child one story; method is the coach's; teaching windows not deadlines; honest states; safe first; records not payments; reuse before rebuild).
**In scope.** Coach app (all of `06`). A minimum Parent Plus receive path: connect, view updates, view schedule and receipts, receive content-free push.
**Out of scope.** `01` section 7.

## 2. Roles and permissions
| Action | Owner | Admin | Coach (assigned batches) | Assistant |
|---|---|---|---|---|
| Quick start, create batches, enrol, archive | Yes | Yes | No (own batches: view) | No |
| Take first attendance | Yes | Yes | Yes | Yes (first marks only) |
| Correct attendance (reason required) | Yes (as teaching coach) | No (D-15) | Yes | No |
| Speak feedback, review, approve updates | Yes | No | Yes | No |
| See safety cards | Yes | Yes | Assigned batches | Assigned batches (health note, pick-up only) |
| Fees, invoices, receipts, UPI settings | Yes | Yes | No | No |
| Messages with parents, announcements | Yes | Yes | Assigned batches | No |
| Trials, waitlist | Yes | Yes | No | No |
| Staff, roles, verification, closure | Owner only | No | No | No |
| Reports | All | All | Own batches, no fee data | No |
Rules: a coach sees only assigned batches; owner is always one person; role changes are logged; removal ends access on next action and keeps past work under the name.

## 3. Core requirement set A: Speak feedback (CP-F1 to F9)
**R-F1 Record.** Given a batch with a class today, when the coach taps Speak, then the app records up to 180 seconds, shows time left, allows pause, restart and stop, and asks for microphone permission with a plain reason. If permission is denied it offers upload of a recorded file or typing.
**R-F2 Transcribe.** The audio is sent only to the provider configured in the adapter, over TLS, with the roster first names as hints, and is not logged. Free provider by default; Paid adapter exists and is disabled unless an approved flag is set. If transcription fails or exceeds a timeout of 60 seconds, the coach sees "We could not turn this into text" with Retry and Type instead; audio is kept at most 24 hours.
**R-F3 Split.** The transcript is split by children's names from the batch roster using rules only: whole-word, case-insensitive matches of first names and recorded nicknames. Text before the first name or after a general phrase ("the whole group...") becomes a batch note. Ambiguous names (two children with the same first name), unknown names and pronoun-only text go to "Needs assigning". The app never guesses. Output: per-child draft (text), batch note, unassigned text.
**R-F4 Review.** For each child the coach can edit text, add skill ticks, attach consented media, skip the child, move unassigned text to a child or to the batch note, or discard it. Children not mentioned are listed ("Not mentioned today") with a quick-add.
**R-F5 Guard.** A child's note, home idea and milestone must not contain another child's name (whole word, any roster name). Nicknames are not detected; the screen says so. Batch notes must contain no child names.
**R-F6 Approve.** Approve all publishes one update per child, in-app only, with exact recipients shown first. Children without a connected parent are held for up to 30 days. Media is allowed only where recorded consent exists for the chosen audience. Approve is idempotent; a second tap changes nothing.
**R-F7 Retention.** Audio is deleted on approve or discard, and in any case within 24 hours. Unapproved transcripts and drafts are deleted after 7 days. Approved updates follow the update retention rule (D-27 open).
**R-F8 Offline.** Recording while offline is allowed and kept on device; transcription waits for a connection; the coach sees "Waiting to send" and never a false success.
**R-F9 Cost and abuse.** Monthly limit per workspace (reuse the scan limit pattern); on reaching it the coach sees a clear message and can type instead.
**Acceptance (all must pass):** S-20 to S-26 and S-19; `unassigned` blocks approve until resolved; transcript text never appears in logs; parent cannot see a draft; audit records approve and discard.

## 4. Core requirement set B: In-app delivery and family connection (CP-G1 to G6, CP-H6)
**R-G1 In-app only.** Child feedback, reports, cards, photos, progress and safety facts are delivered only through Parent Plus. No WhatsApp, SMS or email body contains them. Push body is exactly "New update from your coach"; title "Parent Plus".
**R-G2 Allowed outside the app (default, DEBT-18).** Class Page link and QR; class info sheet; fee reminders to one family; trial replies; parent invite link. None may include a child's progress. Group messages never name a child.
**R-G3 Invite.** The invite text contains coach name, class name and a link only. The link opens Parent Plus sign-in; claim asks for child first name and age; the coach approves after checking. One approved parent per child by default; guardians can be added later (Parent side).
**R-G4 Connected ring.** Today shows "connected / enrolled" per batch and overall, and the list of unconnected children with a one-tap invite.
**R-G5 Held updates.** An approved update for an unconnected child is stored as Held for up to 30 days. When the family connects, held updates are delivered oldest first. The coach sees "held for N families". After 30 days held items expire and are listed once to the coach.
**R-G6 Disconnect.** Access ends at once; held items are not delivered; history stays under the retention rule.
**Acceptance:** S-13, S-14, S-20; a parent connected to child A cannot read child B; push body test; no `wa.me` link carries child content (static test and component tests).

## 5. Core requirement set C: Class day (CP-E1 to E7)
**R-E1 Attendance.** Nobody is pre-marked. Marks: Present, Late, Absent, Excused. Mark-all-present exists, then exceptions change. Save is blocked until all marked and lists unmarked names. A saved class cannot be saved again; corrections create versions with actor, time, old and new value and a required reason (coach only).
**R-E2 One-minute class.** After attendance: step 1 topics (tap from path stages or type; topics are for the group and never a child's achievement); step 2 notice up to 3 children among those present (suggested: longest since noticed; skip allowed): choose a sign from the path or type, level Tried / With help / On own, optional voice note as text; step 3 check and save. Nothing is sent. Saving creates private observations per child (existing `save_observation`).
**R-E3 Voice or taps feed updates.** Observations and topics are inputs to the monthly card and can pre-fill a Speak draft (suggestion only).
**R-E4 Safety glance.** At class start the roster shows health notes and pick-up for each child; missing cards show "Not provided. This does not mean there are no risks".
**Acceptance:** S-17, S-18, S-19; 60-second target measured in pilot; X1 to X10.

## 6. Core requirement set D: Trials, seats, waitlist (CP-J1 to J5)
**R-J1** Request sources: Class Page visitor request (child first name, age, parent first name) or coach entry. Duplicate active request (same child, batch, slot) is refused.
**R-J2** Accept holds one seat for 48 hours; at expiry the seat returns and the request becomes Expired; accept is refused when no seat is free. Decline needs a reason from a list. Propose time sends a proposal; the parent must confirm. Closed states allow no actions.
**R-J3** Enrol: one atomic action creating the child record, enrolment, first invoice setup and a parent invite; requires "parent confirmed joining"; never merges records by name; respects capacity.
**R-J4** Waitlist: ordered by request time; a seat is offered to the first waiting family only; decline or no reply releases it; one offer at a time per batch.
**Acceptance:** S-09 to S-12; concurrency test: two simultaneous accepts for one seat, one succeeds.

## 7. Core requirement set E: Money (CP-I1 to I9)
**R-I1 Records, not payments.** The app records money received outside it. No card, bank or gateway data is stored. The only payment instrument is a plain UPI link built from the coach's VPA, payee name, amount in rupees with two decimals and a short note (no child name by default, max 50 characters).
**R-I2 Flow.** Invoice shown to family in app with "Pay by UPI" and amount; the parent may tap "I have paid"; the coach confirms and a receipt of method UPI is recorded once (idempotent). The app never marks anything paid from a redirect or from the parent's tap alone.
**R-I3 Corrections.** Part payment allowed up to balance; a receipt cannot be edited, only reversed with a reason (the original stays); void only when every receipt is reversed; credit cannot exceed balance; overpayment rules undecided (D-23): refuse and explain.
**R-I4 Plans.** A new fee plan version applies only from its start date after the current version and not in the past; issued invoices never change; discount cannot exceed amount; due day 1 to 28.
**R-I5 Reminders.** One family at a time, gentle or facts-only tone, never a shaming word, to one recipient; opening the message is recorded as "opened, unknown if sent".
**Acceptance:** S-29 to S-32; `upiLink` unit tests (valid, bad VPA, zero amount, long note); reconciliation lists unmatched items.

## 8. Core requirement set F: Safety, consent and trust (CP-K1 to K5)
**R-K1 Safety card.** Contact, health note (only if parent shares), who may pick up, and "parent agreed to record this". Health details need legal review before real use. Private to staff; never in any parent response; read failure shows a warning, never hides.
**R-K2 Consent.** Per child: private-to-family and batch-shared photo and video consent, recorded by the coach from the guardian's agreement, with withdrawal. Withdrawal removes the media from parent views and cancels pending shares; copies saved elsewhere cannot be recalled (shown to the coach).
**R-K3 Name guard.** Everywhere text can reach another family (group notes, announcements, class page), names of roster children are blocked.
**R-K4 Cases.** Safeguarding concern, parent complaint, technical, account. An urgent case that fails to alert shows "call now" with the emergency number; the app is not an emergency service.
**R-K5 Independent triage.** A parent's report about staff is handled by Parent Plus support independent of the academy (D-B2, approved 1 Dec).
**Acceptance:** S-26, S-38, S-41, S-43, S-44.

## 9. Remaining features
All other features (account, profile, batches, schedule, messaging, reports, staff, support) keep their contracts in `docs/product/coach-plus/REQUIREMENTS.md` and `PRD.md`. Changes from those contracts in v4:
1. Child content moves in-app only (R-G1): replaces the WhatsApp hand-off, share kit and child-chat actions of v3.
2. Trial accept holds a seat (D-07 default).
3. Quick start, Teaching Path, Class Page, My Week, waitlist and packs keep v3 behaviour (slices built) unless listed above.
4. A new "Child story" view (CP-C6).
5. Check-ins naming a child are in-app only.

## 10. Non-functional requirements
| Area | Requirement |
|---|---|
| Performance | Today loads under 2 seconds on a mid-range Android with 100 children; attendance save under 1 second after tap; voice draft after stop within 20 seconds for 3 minutes (provider-dependent) |
| Offline | Reads from last good state with a banner; writes refused or held as drafts; never a false success; sync checks the roster before applying |
| Accessibility | 320 px width, 44 px targets, focus order, screen-reader names, status not by colour alone |
| Languages | English first; speech in English, Hindi and mixes; UI in English; other languages later |
| Security | Row-level security by academy and role; direct API access denied for other academies; private buckets; short-lived signed URLs; no secrets in repo; rate limits on sign-in, invites, voice |
| Privacy | Data minimised; fictional data until launch; consent through invite; provider must not retain or train on audio; no child content in logs, analytics or push |
| Availability | Degrades honestly; outages show pending or failed with retry |
| Observability | Events without free text or names; error reference codes shown to users |
| Compatibility | Android and iOS (Expo) and web; QR and link flows on mobile browsers |

## 11. Priorities summary
Counts are in `06-feature-list.md`. Must for the pilot (63) concentrate in: waves 0 and 1 (privacy gate, content-free push, voice), wave 2 (daily loop, family connection), wave 3 (UPI and invoice correctness), wave 4 (trials, sign-in, profile). Should and Could follow pilot feedback. See `10-roadmap-risks-decisions.md`.

## 12. Definition of ready and done
Ready: Feature Contract written (`00` section 4), acceptance criteria testable, copy drafted, privacy check done, scenario IDs chosen, open decisions defaulted. Done: automated tests (unit, database, browser) pass on `MM/development` with names listed; independent review done; scenarios run with evidence; status map row updated; prototype updated if behaviour changed. Never Done by an agent's own summary.
