# Q21 Lane C (Parent app) defects — 6 Dec 2026

Target `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app (dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa), backend parentplus-dev. Fictional data only. Found by Claude Code Q21; independent review pending. No cross-family leak was found (see RUN_LOG "Family isolation").

| ID | Sev | Summary | Pinned |
|---|---|---|---|
| QA-DEF-2101 | S2 | When the coach-feedback feed fails to load, an existing parent is shown the "Your family, your space" create-family form | yes, `e2e/qa-hosted/q21-parent-lane-c.spec.ts` (test.fail) |
| QA-DEF-2102 | S3 | Quick-signal buttons are offered for a class that already ended today; tapping fails with a generic error | no (needs a real ended class; write journey) |
| QA-DEF-2103 | S3 | Parent attendance shows class times in UTC, not the academy time zone; past classes read "scheduled" | no (needs signed-in attendance; write journey) |
| QA-DEF-2104 | S3 | Family plan with end time before start time gives a generic "could not be confirmed… Retry family connection" error, no field message | no (fixture accepts the row) |
| QA-DEF-2105 | S4 | Offline message send says the conversation "may be blocked, the connection ended, or you sent too many messages" | no |
| QA-DEF-2106 | S4 | Sign-up copy says "verify your email" but no verification step exists (no-confirmation is a founder decision until launch, DEBT-21) | no (copy) |
| QA-DEF-2107 | S4 | After a parent disconnects a coach, Explore still lists "Connection request: approved" for that link | no |
| QA-DEF-2108 | S4 | Stale success notice ("Message saved.") stays on screen next to later, unrelated failures (signal, reaction) | no |
| QA-DEF-2109 | S4 | Connection, signal, reaction, message and family-form errors carry no support reference (attendance and sign-up do) | no |
| QA-DEF-2110 | S3 | Sign-up with an email that already has an account says "Check your connection and try again" instead of directing to sign in | no (would create accounts) |
| QA-DEF-2111 | S3 | Ticking a family to-do saves it, but the checkbox and "Open to-dos" count do not change until reload | no (write journey) |

Re-checks of earlier defects (all still reproduce on 605aba0f): QA-DEF-502, QA-DEF-503, QA-DEF-504 (Parent part), QA-DEF-509 (Parent part), QA-DEF-601 (now also on the empty family form, the refused invitation and the family-plan error). Details at the end.

---
## QA-DEF-2101 (S2) Feed load failure looks like a brand-new account
- Steps: sign in as an existing parent (qa-q21-q21r1-parentA, family "Q21 parentA family", child "Mira Test"); make `GET /rest/v1/parent_feedback_feed` answer 503 (browser route; `scripts/10-load-failure.mjs`); reload and wait 20 s.
- Expected (core-parent-workspace-X-017, parent-prd-trace-X-038/X-049): the family and child stay visible; the feed area shows an error with a retry; never an empty or new-user state.
- Actual: Home shows "Your family, your space … Create my family workspace" with an alert "This could not be confirmed… Retry family connection"; the child never appears within 20 s. A parent can type a new family name into that form. The same happens when everything fails at once. Messages, attendance and today's classes each fail correctly on their own (own error + retry).
- Evidence: `screenshots/Q21-forced--feed-top.png`, `screenshots/QA-DEF-2101--01-feed-503.png`, `diag-10-load-failure.json`.
- Suspected: `src/parent/ParentApp.tsx` / `src/parent/service.ts`: the feed is part of the single family load, and any failure leaves `family` empty, so the setup branch renders.
- Commit 605aba0f.

## QA-DEF-2102 (S3) Signals offered for an ended class
- Steps: coach saves a class today 08:24–09:09 IST and one at 11:24 IST (`scripts/04-coach-class.mjs`); after 09:09 parent A opens Home: two "Today's class" cards, both with Running late / Missing today / Dropped off; tap Running late on the first (ended) card.
- Expected (QS-01, QS-03, QS-09): only actionable classes show buttons, or a plain reason; a tap saves or explains.
- Actual: `send_parent_signal` → 403 `{"message":"Not available"}`; screen shows "This could not be confirmed. Keep your entries and retry… Retry family connection"; card stays "Tell your coach in one tap.". The later class works (sent, replaced, reload, coach sees "Mira Test · Dropped off · 09:28", undo clears it on both sides).
- Root cause (hosted function bodies read with `pg_get_functiondef`): `send_parent_signal` requires `now() < cs.ends_at`; `get_parent_today_signals` has no such filter.
- Evidence: `screenshots/p-quick-signals-SC-003--01-sent-parentA.png`, `net-parentA-390.json` (403 row), `diag-05-parentA-390.json`.
- Suspected: hosted `public.get_parent_today_signals` (add the same ends_at rule or a "class has ended" state in `src/parent/ParentApp.tsx`).

## QA-DEF-2103 (S3) Attendance times in UTC
- Steps: coach marks Mira present, Kabir absent for the 08:24 IST class; parent A and B open Home.
- Expected (parent-attendance-X-010, PRD P7.1 "dated session record", AGENTS/Coach Plus rule: dates follow the academy time zone Asia/Kolkata): 08:24 IST.
- Actual: "Choose a class date at the academy. Class times below are shown in UTC." then "2026-12-06 02:54 UTC · scheduled / Coach recorded: present". A class that ended with attendance recorded is labelled "scheduled".
- Evidence: `home-text-parentA-390.txt`, `home-text-parentB-390.txt`, `screenshots/Q21-parentA-390--01-home-top.png`.
- Suspected: `src/parent/ParentAttendance.tsx` line 39 (`toISOString().slice(0,16) … UTC`).

## QA-DEF-2104 (S3) Family plan end before start: no field message
- Steps: Explore → Add a family plan; title "Q21 museum visit", date 2026-12-07, start 10:00, end 09:00; Save family record.
- Expected (core-parent-workspace-X-003/004): plain field message ("End time must be after start time"), input kept, nothing saved.
- Actual: "This could not be confirmed. Keep your entries and retry, or refresh your saved records before entering them again." plus a "Retry family connection" button. Input kept; with end 12:00 it saves once.
- Evidence: `screenshots/core-parent-workspace-X-004--01-plan-end-before-start.png`, `diag-09-workspace.json`.
- Suspected: `src/parent/ParentApp.tsx` saveSheet (no client check; database constraint error mapped to the generic copy).

## QA-DEF-2105 (S4) Offline send blames block/limit
- Steps: Home → Messages; type "Q21 offline attempt"; go offline; Send message.
- Expected (MS-08, CP12.2-F): readable retry message, text kept.
- Actual: text kept (good), but copy is "Could not send. The conversation may be blocked, the connection ended, or you sent too many messages this hour." Back online, Send stores exactly one copy.
- Evidence: `screenshots/p-messages-SC-009--01-offline-send.png`, `--02-retry-online.png`.
- Suspected: `src/messages/service.ts` error mapping (network errors fall into the refusal copy).

## QA-DEF-2106 (S4, copy) Sign-up promises email verification that does not happen
- Note: no e-mail confirmation until launch is a recorded founder decision (AGENTS.md section 8, 5 Dec 2026 evening; DEBT-21). The defect is only the copy mismatch; core-parent-identity-X-035 is NOT APPLICABLE until launch.
- Steps: sign up at /parent with qa-q21-q21r1-parentA@example.test.
- Expected (PRD P1.1 "without implying an account exists until verified"; sign-up copy "verify your email"; parent identity rules use the "verified email"): a verification step before the family workspace.
- Actual: the account is signed in immediately (POST /auth/v1/signup 200 then family setup). core-parent-identity-X-035 (unverified email cannot connect) cannot be produced on this backend.
- Evidence: `screenshots/Q21-parentA--01-signup-submitted.png`, `--02-family-setup.png`, `diag-02-parentA.json`.
- Suspected: sign-up copy in the shared auth screen (`App.tsx` / auth component): drop "verify your email" until DEBT-21 is re-enabled.

## QA-DEF-2107 (S4) "Connection request: approved" after disconnect
- Steps: parent B disconnects "Q21 Fictional Academy q21r1" (Explore → Disconnect → tick → Confirm). Coach re-invites, B claims, coach rejects. Open Explore.
- Actual: "Connection request: rejected" and "Connection request: approved" are both listed for Kabir Test although no connection is active. Feedback, messages, attendance and signals are correctly gone.
- Evidence: `screenshots/core-parent-identity-X-002-reject--03-parent-after-reject.png`, `screenshots/core-parent-identity-X-034--04-explore-after.png`, `diag-12-reject-reuse.json`.
- Suspected: `src/parent/ParentApp.tsx` Explore list of `connectionRequests` (no link state).

## QA-DEF-2108 (S4) Stale success notice next to new failures
- Steps: send a message (shows "Message saved."), then go offline and tap a quick signal or a reaction.
- Actual: alerts read "…could not be confirmed… / Message saved." and "Message saved. / Your reaction could not be sent." at the same time.
- Evidence: `diag-09-workspace.json` (offline-signal, offline-reaction), `screenshots/p-quick-signals-SC-009--01-offline.png`, `screenshots/p-reactions-SC-006--01-offline.png`.
- Suspected: `src/messages/MessageThread.tsx` notice is never cleared.

## QA-DEF-2109 (S4) No support reference on most Parent errors
- Observed: attendance failure "Reference: PP-GGQUV7-1" and sign-up failure "Reference: PP-0XZI8H-1" carry a reference; invitation refusal, quick-signal failure ("This could not be confirmed…"), reaction failure, message failure and family-form errors do not (parent-prd-trace X-005/013/024… expect "a safe message with a reference").
- Evidence: `diag-09-workspace.json`, `diag-10-load-failure.json`, `screenshots/core-parent-identity-X-013--01-review.png`.
- Suspected: `src/parent/ParentApp.tsx` run() error mapping, `src/messages/service.ts`, `src/parent/FeedbackReactions.tsx`.

## QA-DEF-2110 (S3) Duplicate sign-up blamed on the connection
- Steps: /parent → Create an account with qa-q21-q21r1-parentA@example.test (already registered) and a valid password → Create account.
- Expected (PRD P1.1 X-003): "An account already exists for this email. Sign in or reset your password."
- Actual: "! Action needs attention — This request could not finish. Check your connection and try again. Reference: PP-0XZI8H-1" (auth sign-up answered 422 for the coach duplicate in the same way).
- Evidence: `screenshots/parent-prd-trace-X-003--01-duplicate-signup.png`, `diag-15-extra-A.json`, `diag-01-coach.json` (422).
- Suspected: sign-up error mapping in the shared auth screen (`App.tsx`).

## QA-DEF-2111 (S3) To-do tick does not update the screen
- Steps: parent A Home → Family to-dos → tick "Q21 pack clay apron"; wait 5 s; reload.
- Expected (PRD P2.3 X-044): item shows done at once, Open to-dos drops to 0; tapping again reopens it.
- Actual: after the tap the box stays unticked and the count stays 1, with no status; after reload the item is ticked and Open to-dos is 0. A parent who taps again (because nothing changed) silently reopens it.
- Evidence: `diag-16-todo.json`, `screenshots/parent-prd-trace-X-044--03-after-click.png`, `--04-after-reload.png`.
- Suspected: `src/parent/ParentApp.tsx` Check action → `refreshedAfterSave` not re-reading `family_todos` (or a stale list).

---
## Re-checks of open defects
| ID | Result on 605aba0f | Evidence |
|---|---|---|
| QA-DEF-502 | Still reproduces. 1280x800: Save child sits at y 847–893 (viewport 800), mouse click and wheel scroll fail; only keyboard Enter saves. Parent Home tab at y 840–897 not hittable on first load. | `screenshots/QA-DEF-502--01-recheck-1280x800.png`, `diag-02b-parentB.json`, `diag-09-workspace.json` |
| QA-DEF-503 | Still reproduces. axe aria-required-children (critical), 2 tablists: child switcher "tab,button" (Add child button inside) and bottom nav "tab,tab,button,tab,tab" (+ button). | `diag-09-workspace.json`, `screenshots/QA-DEF-503--01-home-390.png` |
| QA-DEF-504 (Parent) | Still reproduces: label-content-name-mismatch, 3 nodes ("My family setup", "Choose child Mira Test", "Add a child") at 390 and 1280. | `diag-09-workspace.json` |
| QA-DEF-509 (Parent) | Still reproduces at 390x844: 4 targets under 24 px high ("See week →" 61x15, "Add" 21x15 ×2, "Refresh" 42x15). None at 1280. | `diag-09-workspace.json` |
| QA-DEF-601 | Still reproduces (pinned QA-PAR-007 still fails as expected) and is wider: empty family form, refused invitation, family-plan error and blank message send all show "Retry family connection". New pin "QA-DEF-601 empty family form…". | `diag-02-parentA.json`, `screenshots/Q21-parentA--05-child-empty-name.png`, `screenshots/QA-DEF-601--02-empty-family-form.png` |
