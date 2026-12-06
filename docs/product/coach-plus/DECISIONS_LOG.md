# Coach Plus decisions log
Rows below are AI-drafted and reversible (tier 2 or 3) unless they say the founder stated them. They never override the approved prototype (see BASELINE.json).
| Date | Decision | Why | Where |
|---|---|---|---|
| 29 Nov | Quick start = one form (class name, time today, up to 12 children) creating batch, children, today's class; class length fixed at 1 hour | Shortest path to a first marked class; reuses existing save functions, no database change | slice A |
| 29 Nov | Class safety card reads only `student_safety_notes` (coach-only table); a failed read warns instead of hiding | Safety: silence must never mean "no allergies" | slice A |
| 29 Nov | Teaching path built in parts: pure rules + `PathDrafter` interface with template stand-in first; screen and database after. Parent sees only the latest approved version | Works with no AI key or cost; visibility rule proven before any storage exists | slice B |
| 29 Nov | Coach-shared page is a separate additive table `coach_pages` with unlisted random-token link; C1.3 listing stays private; area-only location, no children, off by default, needs Verified profile, auto-unpublish on unverify; listing label "Sport" becomes "Activity" (column unchanged) | Different visibility from C1.3 (D-03); nothing becomes discoverable | item 6 (P4) |
| 29 Nov | Fee plans v1 = calculator feeding existing batch fee/invoice paths; no plan tables yet | No database change; keeps invoice contracts intact | item 8 (P4) |
| 29 Nov | CHANGES 2.1-F1: My Week shows several academies in one weekly view (tagged, never merged, no student data). Live app has one academy per owner; multi-academy source is a stand-in until candidates 015-018 are activated | Coaches who work at several academies need one week; academy data stays separate | item 8 (P4) |
| 29 Nov | Coach-unwell notice reuses existing cancel + family notice path; one notice per batch with a next action; coach reviews before sending | Every coach action that affects families reaches families, with a next step | item 8 (P4) |
| 29 Nov | HOSTED parentplus-dev: applied additive migration `coach_page` (= candidate 202611290040). Validated on a disposable database first; table empty, no real data | Founder standing direction allows additive dev migrations, recorded | checkpoint 2026-11-29-p4-coach-page-week-fees.md |
| 29 Nov | C1.3 Listing keeps its "Sport" label for now: its locked acceptance test names it. New coach page uses "Activity". Renaming needs a contract-branch change | Build PRs must not edit e2e/acceptance | item 6 (P4) |
| 29 Nov | Slice C D-C1: kit appears only after attendance is saved (not during marking) | Keeps "nobody present without the coach's save" trivially true; one extra screen state | slice C |
| 29 Nov | D-C2: spotlight children come from children saved present/late in this class, 3 max, reusing pickSpotlight | Reuse, no new ranking; absent children cannot be noticed | slice C |
| 29 Nov | D-C3: quick taps become private recorded observations per child (existing save_observation RPC), no new table | No database change; coach-only by existing rules | slice C |
| 29 Nov | D-C4: group text has class name, date, present count, optional topic; never a child's name; name-guard blocks Share if a roster name appears (whole words, 3+ letter name parts, whole academy; revised after independent review) | Safer than trusting the coach/AI; false positives are fixable by editing | slice C |
| 29 Nov | D-C5: AI is an interface (`UpdateDrafter`) with a template stand-in; failure leaves a manual box | No key or paid service needed; matches rule "AI only drafts" | slice C |
| 29 Nov | D-C6: share = `wa.me/?text=` link (no number), 500 character limit; app never sends | Reuses WhatsApp link pattern; coach chooses the group in WhatsApp | slice C |
| 29 Nov | Skip Cezar for the Coach Plus build (founder chose option 1) | Default runner needs a paid Codex subscription; Superpowers + independent reviews already cover the need | docs/product/coach-plus/CEZAR_ASSESSMENT.md |

## Founder-approved decision — independent triage for parent reports

**1 Dec 2026 · DEF-B2 · Approved by the founder in chat.** A parent’s report about academy staff goes to a designated Parent Plus support owner who is independent of the academy. Academy membership or ownership confers no access to the report or its triage status. The support owner is responsible for reviewing and acting on the report.

The implementation contract and open verification are recorded in [Parent messages](../parent-messages/ACCEPTANCE.md). Existing reports stay private until the independent support workflow is available and verified.

## Open conflicts found by the 30 Nov audit (not decisions)
| Item | Conflict | Recommendation (not yet decided or built) |
|---|---|---|
| D-15 and the attendance assistant | D-15 (founder, 26 Nov): only the coach corrects attendance, with a reason. `assistant_save_attendance` can change saved marks with no reason | Treat as a defect: the assistant saves first marks only |
| D-15 and the owner | In the app the owner is the only coach identity, so owner correction fits today | Define "coach" before more staff roles are added |
| D-30 pilot scope | Open. START_HERE asks for new features behind flags; the audit found no flags | Choose the pilot set before real users |
| 4.2-F1 and rotation | The 7-day "needs feedback" queue can outpace noticing 2 or 3 children per class | Count a child as due only after their turn in the rotation |

## Superseded as targets by the prototype (baseline v2, 30 Nov 2026)
The rows stay as history of what was built. The target is now the prototype; the app changes when each area is rebuilt, test first. Nothing is removed only because the prototype omits it.
| Area (earlier AI choice) | Target from the prototype |
|---|---|
| Quick start: one form, 12 children, time today | Class name, type, free-text day and time, first names, sample-photo path; then choose the next step |
| Safety card: only when a note exists | Every child listed per batch; "Not provided" is never shown as safe. Keep the failed-read warning |
| Teaching path: typed description, up to 6 stages | Up to four questions (record, type or skip) or a sample; stages with when-window, activities and signs |
| One-minute class (D-C2 to D-C6) | Topics, up to 3 suggested children (coach may change), sign plus Tried / With help / On own, check, save; group recap with no names, then one message per noted family. Keep the name guard |
| Child card: monthly report extension | Month's attendance, topics, dated observations with level, optional home idea, explicit approval, re-approval if records change. An extra "next in class" line is not shown; keeping it is allowed |
| Coach page and visitor form | Batches with ages, fee, first activities and seats; ask for a trial or join the waitlist. Keep the verified gate and no children or exact address |
| Trials: accepting holds no place | One queue; accept holds a place and is refused when full; a proposal is not booked until the parent confirms; waitlist offered oldest first |
| Repeating classes: one weekly slot | Several weekdays, up to a date, preview. The 12-week limit stays unless the founder removes it |
| Holidays, make-ups, venues, My Week | One holiday screen with explicit cancel and notice; make-up capacity and expiry; venue end dates; own slots with clash and travel warnings |
| Fees and unwell notice | Fee plan versions and pack, term and camp records; "I cannot teach today" shares no health reason |
| Follow-ups, messages, kind check-in | Follow-ups linked to records; message inbox and Today queue, closed when enrolment ends; check-in after 2 recorded absences (the 3-absence alert is not removed by omission) |
| Reports, settings, support, staff | Four reports with definitions; preferences and data requests; case categories, urgency and history; staff roles beyond the attendance-only assistant |
| Rotation recommendation ("due only after turn") | Withdrawn: the prototype uses a simple 7-day rule |

## Conflicts: your earlier explicit decisions against the prototype (OPEN, not resolved)
Both are in the top tier. Until you decide, current contracts and locked tests stay unchanged.
| ID | Earlier decision | Prototype |
|---|---|---|
| K1 | Approved provider listing: private publish, field called "Sport" (locked test) | Different listing fields, no "Sport" |
| K2 | Approved coach "Needs you" rules and wording (21 Nov) | Counts published updates; other wording and destination |
| K3 | Approved overdue-fees changes (grouping, totals, exclusions) | Filtered per-invoice list; other wording |
| K4 | D-15: only the coach corrects attendance | Coach and a teaching Owner may correct; "coach" is undefined for an Owner |
| K5 | Master instruction: privacy is not a gate before launch | Safety card requires a parent-agreement tick (is that product behaviour or a mock note?) |

Also unsettled: whether families are told automatically (28 Nov: actions must reach families) or only when the coach taps send (prototype); make-up eligibility (D-11).


## Founder decisions on open conflicts K1–K5 — 1 Dec 2026 (explicit, stated by the founder in chat)
Branch ai/coach-plus-k1-k5-decisions; parent MM/development; starting SHA 4554a01; purpose: record decisions; destination: MM/development via PR.

| ID | Decision | What it changes |
|---|---|---|
| K1 | Prototype V3 wins | Listing fields follow V3; "Sport" and its locked test are superseded (locked tests change only through a human-requested PR) |
| K2 | Prototype V3 wins | "Needs you" rules and wording follow V3; 21 Nov rules kept only where V3 is silent |
| K3 | Prototype V3 wins | Overdue-fees grouping, totals and wording follow V3; 21 Nov exclusions kept only where V3 is silent |
| K4 | Coach or a teaching Owner may correct attendance | An Owner acting as coach counts as the coach; everyone else is blocked (clarifies D-15) |
| K5 | Drop the parent-agreement tick for now | Treated as a mock note; privacy is not a gate before launch (Part 1 A) |

Still unsettled: automatic reach to families vs coach taps send; make-up eligibility (D-11).

- 2026-12-01 (AI, recommended option, not separately approved, reversible): trial enrolment reuses an existing child only on same name and same guardian phone; same name with a missing phone is refused with a clear message rather than guessed or duplicated. See docs/product/trial-guards/ACCEPTANCE.md.
- 2026-12-01 (Track G, DEBT-12, follows founder decision K5): safety card no longer needs the parent-agreement tick. Form, rules and service drop it; candidate 202612010062 makes save_student_safety_card's agreement argument optional and ignored (4-argument calls from old clients still work), drops the check on consent_recorded, new cards store false, old cards keep true. Reversible (rollback notes in the SQL). Not applied to hosted.

- 2026-12-01 (Track K, Schedule V3 review fixes, AI, recommended option, not separately approved, reversible): Missing attendance lists every non-cancelled class with no attendance saved whose end time has passed, including classes that ended earlier today (before: only earlier days). A class set to completed by hand with no attendance saved shows the chip "Not marked" and stays in the list, so the chip and the list agree; Completed means attendance was saved. Weekly rhythm and Missing attendance read at most 500 classes; when the cap is hit the screen says it shows the first 500, Weekly rhythm does not claim "No upcoming class", and Missing attendance shows "+N more" beyond 10 rows. Post: Milestone and Try at home keep raw text while typing and are trimmed on save; a note line starting with "Skills: ", "Milestone: " or "Try at home: " is read as that field (known limit); a chip or field that would pass the 10,000-character cap shows a message.

- 2026-12-02 (Track L, AI, open product question, not decided): the coach role is hardcoded to Owner in App.tsx. When roles arrive, a Coach (non-Owner) would lose the Profile and Listing rows from the Menu, as V3 shows them for Owner only. Whether a Coach should still reach their own profile is for the founder. Also recorded: the Coach/Parent space switch now lives in Menu > Settings and account (V3 has no such toggle on coach screens).

- 2026-12-02 (Track O, Pause/Resume enrolment V3 3.2-F5, AI, recommended option, not separately approved, reversible): pauses live in a new additive table `enrolment_pauses` (no change to `enrolments`), changed only by owner-only functions `pause_enrolment` / `resume_enrolment`. Paused children leave attendance rosters (coach and assistant), absence alerts and the batch list; a month paused on every day gets no new invoice, a part-paused month is billed in full. Resume ends a running pause yesterday or cancels a future one; nothing is deleted. Candidate 202612020010 (not applied). Details: docs/product/pause-resume/ACCEPTANCE.md.

- 2026-12-02 (Track O review fixes for PR #114, AI, recommended option, reversible): no payment bypass for a fully paused month (clear message instead); existing 3-absence alerts survive a pause and are tagged "paused"; a pause is refused when an ended class in the span has no mark for the child; paused/resumed save races get a reload message.

- 2026-12-05 (V6 lane L6, P69; FOUNDER-APPROVED via P28, replaces the PROVISIONAL D-roles note in PR #245): D-04 kept as in the v4 prototype: only the owner manages staff. An Admin may open the staff screen read-only with the line "Only the owner manages staff."; the database refuses grant and revoke from an Admin (candidate `202612051560_staff_owner_only.sql`).

- 2026-12-05 (V6 lane L6, P69, from G6 review P72; AI, recommended option, PROVISIONAL, reversible): (1) trial transitions kept beyond pack 08 because they only close or park a request and never hold a seat: Proposed to Declined, Proposed to Waitlisted, Accepted to Declined (releases the seat at once). (2) Known S-08 over-blocking risk, accepted for privacy: a child whose name is also a common word (for example "Joy") blocks that word on the Class Page; archived children still count; the database word boundary is ASCII, so a Devanagari name followed by a vowel sign or danda is not guaranteed to be caught by the database (the app check still runs). Revisit if coaches report false refusals.
- 2026-12-05 (V6 lane L6, P69, after G6 review P66; AI, recommended option, PROVISIONAL, reversible): (1) D-trial-status: trial requests follow the pack 08 status model (Proposed and Cancelled added; refusal wording "The last place is taken. Propose another time."). (2) D-same-name: enrol never reuses a child by name, even with a matching phone; a same-name enrol needs the recorded parent confirmation and always creates a new record. (3) S-08 N3: nine digits are allowed on the Class Page; 10+ refused; roster child names are refused in the database too. (4) D-roles (unchanged, kept for founder visibility): the app lets an Admin add and remove Coaches (staff ACCEPTANCE BR-05), while the v4 prototype Admin screen says "Only the owner manages staff" (D-04 open there). Details: `docs/product/trial-requests/ACCEPTANCE.md`, `docs/product/coach-plus-coach-page/ACCEPTANCE.md`.
- 2026-12-05 (V8 lane L8, P76; AI, recommended option, PROVISIONAL, reversible): S-44 urgent safeguarding case without a server-side owner alert. Options: (1) fail closed in the app now: every urgent case without a confirmed alert shows "Call them now. In immediate danger, call 112." and "Send alert again" (Recommended, built in #273); (2) build the owner push alert (content-free "New update from your coach") now; (3) hide "urgent" until (2) exists. Chosen (1); (2) is recorded as V4_DELTA D-K5-ALERT (about a day across two lanes, needs coach push sign-up). Reason: safe and honest today, no child content leaves the app, no safety path removed.
- 2026-12-05 (V8 lane L8, P76-2; AI, recommended option, PROVISIONAL, reversible): how the urgent-case alert reaches the owner (D-K5-ALERT). Options: (1) in-app owner notice row read on Today (Recommended, server built: `owner_notices`, `alert_case_owner`); (2) coach browser push (no coach push sign-up exists yet); (3) both. Chosen (1): no new service, no child content outside the app (the notice holds only a case reference), works today; push can be added later on the same function. `open_support_case` keeps returning a uuid because locked oracle S-44 T14/T15 read it as an id; the client uses the new `open_support_case_v2` (jsonb).
- 2026-12-06 (V4 lane L4, P97, decision by orchestrator P28 after the third G4 review): S-15 repeat control. The PROVISIONAL option A (keep "first date + number of weeks", P68/P74) is RETIRED; option C is built: v4 day chips, Start, End, "Generate up to", "Preview dates" and the empty line "Nothing new: they already exist or fall on holidays.". Kept from the old card so no capability is lost: a Sunday chip and a "Starting from" date (defaults to today). Limit unchanged: at most 12 weeks. Product copy "<n> classes will be created" and "Create <n> classes" kept (v4: "<n> classes to create", "Create these classes"); reversible.
- 2026-12-06 (V8 lane L8, P96, decision by orchestrator P28 after the G8 review at 4ad87d4; AI, recommended option, PROVISIONAL, reversible): S-45 had two account-data implementations. Options: (1) `account_requests` (verified-state model: received, then verified; `request_account_action`; `DataRequestsCard`) is the one closure path (Recommended: it is the reviewed model and the one the S-45 oracle T10-T19 tests); (2) keep `account_closure_requests` (requested/cancelled only, no verification step); (3) keep both (two closure buttons, two truths). Chosen (1): Settings mounts `DataRequestsCard` (closure request and status, including "Verified"); `AccountDataCard` keeps only the full backup export, filtered to the own academy (EX-04), and offers no closure. The `account_closure_requests` table and its functions stay in the database (additive only, nothing dropped); no screen writes them.
- 2026-12-06 (FOUNDER decision, relayed by orchestrator P28 to P96; not provisional): urgent-case alert (D-K5-ALERT) option A is kept for M1: the alert goes to the academy owner only (in-app owner notice), with no backup contact. A backup-contact alert can come later (about a day of work).
- 2026-12-06 (V7 lane L7, P95; AI, recommended option, PROVISIONAL, reversible): (1) "Packs, terms, camps" opens a new v4 "Packs, terms and camps" page (records only) instead of the monthly Fees screen; camps reuse the workshop records (fee, kit, capacity as separate lines); class packs and terms are not built and the page says so. Options: route to Workshops (title would not match v4), keep Fees (no camp form, S-42 T7 stays red), **new page (chosen)**. (2) The child card approval is stored on the server (`child_cards`) and fails closed: if the server does not confirm, nothing is approved on the device. A parent screen that reads `child_cards` is not built yet (parents still get the sent card as an in-app update).
- 2026-12-06 (V7 lane L7, decision by orchestrator P28, recorded by P98; PROVISIONAL, reversible, founder may reverse): S-27 (c) **a sent card is a dated snapshot; a later change produces a new card, and the old one is never silently edited.** Options: (1) edit the sent card in place (the family would see text change without notice; rejected), (2) recall the sent card from the family (needs a parent-side withdraw and a notice; deferred), **(3) dated snapshot (chosen)**: what the family already received stays as sent; the server withdraws the approval of that month by trigger whenever attendance or notes change (candidate 202612061200), and the coach approves and sends a new card. The panel states it after sending: "A sent card is a dated snapshot. If the records change later, you approve and send a new card; the one already sent is never edited." Supersedes P54's 5 Dec note "a monthly card already sent to a parent cannot be withdrawn yet".
