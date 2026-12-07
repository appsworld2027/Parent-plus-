> Review evidence from one read-only agent, 30 Nov 2026 (baseline v2). A snapshot, not a decision: see [README](README.md) for what was applied. Findings are from reading unless it says executed.

# UI test audit against the Coach Plus prototype (read-only)

## Method and limits
- All files in tests/component (29), e2e/*.spec.ts, e2e/support (7), e2e/acceptance (11, locked, report only) and qa/lab (8) were read. Files not read: none.
- No test was run. Every "passes/fails" statement is a static inference.
- The prototype was compared by reading BASELINE.json, 0.css, the journey map and targeted excerpts and searches of prototype/src, not every source line. "Not found in prototype" means not found that way, and never means obsolete. Holiday screens and the staff, reports, check-in and venue screens were not compared string by string.
- Wiring means an import search of src/ and App.tsx.
- Verdicts: ALIGNED, CONFLICT, PARTLY, VALID (Parent app or infrastructure), UNWIRED. "Extra" behaviour that the prototype lacks stays valid.

## Findings that matter most
1. **Unwell notice, CONFLICT.** Prototype CP-11.1 (n3.grow.js V.unwell) says "No reason about your health is shared" and "No message goes out until you send it". Its sample notice reads "... is cancelled. I will share a new time soon." The app, at src/classes/unwell.ts:16, writes "your coach is unavailable". e2e/week-fees-unwell.spec.ts "UN-02/03 unwell: review shows the exact family notice, then confirm cancels the class and tells families" asserts that phrase (line 26) and automatic sending (lines 28-30). Founder direction of 28 Nov ("every coach action that affects families must also reach families") can justify delivery, but not the health reason. Change the wording test-first. Decide the send step explicitly. Keep the review, partial-failure, retry and no-false-"sent" assertions.
2. **Attendance correction (D-15, founder).** tests/component/StaffAssistant.interact.test.tsx "Mark everyone present fills all; existing marks are shown selected" (about lines 78-81) lets an assistant change a saved mark on screen. The prototype refuses ("Attendance is already saved.") and corrects with a reason. The test does not click save. Add tests that saved marks are read-only or need the coach's correction. support/backend.ts:154 already enforces a reason.
3. **Three components are tested but not wired:** checkins/CheckinsCard (CheckinsCard.interact; the wired one is CheckInCard, tested in G6), settings/DataRequestsCard (the wired one is account/AccountDataCard), reports/ReportsCard (the wired one is AcademyReportCard). Green results prove nothing about the app. First move any unique assertion (WhatsApp hand-off, data requests, CSV) to the wired component or record it as a gap, and only then retire anything.
4. **Navigation.** The prototype has Today, Schedule, Post, Students, Fees (Fees hidden for role Coach), marked with aria-current. Provider and listing sit under the menu. App.tsx:64-67 and 285-289 render seven tabs (adding Profile and Listing), label Post as "Feedback", and use aria-selected. Many tests lock this in.
5. **Today.** Prototype stats are Fees collected, Attendance and Children updated (percentages, with a definition view). TodayClasses.tsx shows Classes today, Cancelled and Attendance saves. "Your teaching workspace" was not found in the prototype. Prototype "Needs you" has up to eight queues; the app tests cover feedback and fees.

## e2e/prototype-visuals.spec.ts (not locked)
reference() (lines 8-28) loads the OLD founders/prototypes HTML.

**Coach assertions compared with the OLD prototype:**
- VIS-01: line 58 phone background; 59 Sign in background and radius; 60 label colour, size and weight; 61 Email background, colour, border, radius and size.
- VIS-02: line 76 heading colour, size, weight, line height and spacing; 77 tablist height, radius, background, border, bottom, left and right; 78 Today SVG path; 81 stat border radius; 87 Batch name background, colour, border and size.
- VIS-04: line 128 coach phone width, height and radius.

**Coach assertions not using the old oracle:**
- 62-64 and 129: pastel tokens and paper. The six-token check reads only the prototype CSS, so it never tests the app.
- 65-66: Bricolage on a Coach input. This is self-asserted and contradicts Coach Plus.
- 82: mint, blue and sun backgrounds. The colours match the prototype, but they are attached to the wrong three stats.
- 89-93: Feedback tab, no Post label, aria-selected.

**Parent coverage, keep unchanged:** VIS-03 (97-121, including the aurora helper) and VIS-04 lines 131-148 (geometry, modal containment, 1280x800 scroll, 320px no overflow, aurora). Also keep the pageerror and screenshot hooks (49-51).

**What Coach Plus specifies (src/0.css, b.shell.js) and whether the current app would pass (static):**

| Item | Prototype | App | Result |
|---|---|---|---|
| Phone background | #0c1722 | same | pass |
| Phone (desktop) | 390 x 820 (max 100vh-24px), radius 26, 1px line border | PrototypeFrame: 860 high, radius 42, inside a 410 x 882 bezel | fail |
| Full bleed | max-width 800px | at or below 530px | fail between 531 and 800 |
| Font | 14px/1.45 Inter, system-ui | Bricolage in Typography when loaded | fail |
| h1 | 27px, line height 1.15, spacing -0.4 | 30 / 31.5 / -1.2 | fail (colour: ink #f9fbfd against #fff) |
| Nav | in flow, margin 0 10 10, #111a24, 1px line, radius 20, padding 6/4 | floating, 12/12/14, height 70, radius 24, #141417ef | fail |
| Nav items | text glyphs, 600 11px, min 48, radius 14, current = ink on #1c2f40; Post is a white 46x34 box, radius 14 | SVG icons, 10.5px, min 52, 56x56 raised Post | fail |
| Tab set and state | 5 tabs, "Post", aria-current | 7 tabs, "Feedback", aria-selected | fail |
| Stat tiles | radius 16, padding 10/8, text #0b1a28, value 20px, label 11/700 | radius 14, value 19, other labels | fail |
| Inputs | #1c2f40, 1px #24384a, radius 12, min 44, 11px padding, inherited 14px, ink | background, border, radius and height match; 13px, #fff (auth) | partly |
| Primary full-width button | white on black text, radius 14, 12.5/700, min 44 | white, black, 14, 13.5/800 | partly |
| Focus ring | 3px sky | Coach frame: 2px #FFD23F | fail |

Overall, a realigned Coach half would fail today.

**Realignment without losing coverage:**
1. Move VIS-03 and the Parent part of VIS-04 unchanged into a Parent visual spec.
2. In a Coach spec, use docs/product/coach-plus/prototype/coach-plus-prototype.html as the oracle. It runs its own script, so use its #reset (sign-in) and #start (Today) controls. Do not strip or inject Bricolage.
3. Replace every old comparison one for one with the matching computed-style comparison (#phone, h1, #nav, .stats button, input, .btn.p.w).
4. Replace the SVG-path check with glyph, label, order and aria-current checks. Add the Fees-hidden-for-Coach case and the 800px breakpoint.
5. Keep pageerror, font-loading (for Parent Bricolage), containment, overflow and screenshots. Add Coach 320px overflow.
6. Where the app differs, record a named known gap with the expected value. Do not delete or loosen assertions. AGENTS.md: this spec's old-oracle failures are no reason to change Coach Plus behaviour.

Shared auth, AuthGate, PrototypeFrame and Typography still use the Parent palette and font (the G10 note, also listed in coach-palette.test).

## Locked acceptance (report only; change only through a human-requested PR on a contract branch)
| File | Verdict, steps | Evidence | Recommendation |
|---|---|---|---|
| coach-needs-you | PARTLY, CP-7.1 | "AC-01 Today shows a "Needs you" heading above "Your teaching workspace"" locks a heading not found in the prototype; AC-02 "No update for over a week" (prototype "Nothing recorded in 7 days"); AC-05/AC-10 "New requests will show here" (prototype "All caught up. Everything loaded and nothing is waiting."); opens "Feedback for parents" | Realign strings and anchor; keep counting, honesty and error cases |
| coach-needs-you-fees-overdue | PARTLY, CP-7.1/10 | AC-01, AC-11, AC-15 "N fee(s) overdue" (prototype "N children with overdue fees", "across all months"); AC-02 order matches; AC-03 'Fees overview'/'Overdue' headings (prototype opens a Fees list; its Overdue filter exists, the Today link argument was not confirmed) | Realign wording; keep money and date rules |
| coach-spotlight | VALID extra, CP-7.1 | SP-01..14; Spotlight not found in the prototype; SP-09 opens "Feedback for parents" | Keep; decide placement; update destination name with navigation |
| login-academy-isolation | ALIGNED on behaviour, CP-1.x | AI-01..04; uses Today and Students tabs | Keep |
| login-recovery | PARTLY, CP-1.x | RC-01..10; uses 'Open support and diagnostics' (prototype: menu, settings, support); compare messages with 3.entry.js M | Keep behaviour; realign entry point |
| login-signin-verification | ALIGNED (strings not all compared), CP-1.2/1.5/1.6 | SI-01..12 and Login-wide | Keep |
| login-signup-password-rules | ALIGNED (SU-12 is fixme, so unproven), CP-1.1 | prototype also requires 15 characters | Keep; string check |
| login-session-stability | CONFLICT (navigation only), CP-1.6 | composeFeedback lines 113-119 uses tab 'Feedback': SS-01 and SS-05..SS-08; also lines 196, 210, 241 | Rename to Post by contract change; keep draft and session assertions |
| login-signout-change-password | CONFLICT (navigation only), CP-1.7/1.8/14.3 | makeDrafts line 243 'Feedback'; "SO-07 coach B signing in after coach A..." loops Today, Schedule, Feedback, Students, Fees (about line 457); support-menu sign-out | Same |
| provider-listing-publish | CONFLICT (navigation, one label), CP-4.x | LP-01..12; 'Listing' tab (line 20), label 'Sport' (11-15; coach page test requires "Activity") | Move entry under menu; label by contract change; keep publish rules |
| provider-profile-verification | CONFLICT (navigation), CP profile | PV-01..12; 'Profile' tab (line 27) | Move entry; keep verification and permission rules |

Until those contract changes land, removing the old tabs breaks locked tests, so sequence the contract PR first.

## tests/component
All are wired unless marked UNWIRED.

| File | Verdict, steps | Evidence | Recommendation |
|---|---|---|---|
| AttendanceCorrection.test | ALIGNED, CP-7.3 | HIST-UI-01..04, reason and history | Keep |
| CheckinsCard.interact | UNWIRED, CP-12.1 | CK-01..05; no importer | Finding 3 |
| ClassCloseKit.interact | PARTLY, CP-7.4/8.1 | SPOT-UI, AC-11/12, TAP-UI, offline, failure, AI, privacy, preview, share, empty, a11y. Prototype uses topics plus path signs with Tried / With help / On own and 2-3 suggested children; app uses fixed quick taps | Keep safety cases; add path-sign and topic cases |
| ClassCloseKit.test | PARTLY, CP-7.4/8.1 | CS-C1..C3 | Same |
| CoachThread.test | ALIGNED extra, CP-12.2 | MS-04 | Keep |
| DataRequestsCard.interact | UNWIRED, CP-14.3 | ST-01/02/04, rpc request_account_action | Finding 3 |
| FollowupsCard.interact | PARTLY, CP-12.4 | FU-01..07; prototype closes only with an outcome (Paid, recorded / Parent replied / No longer needed); exact outcome parity not re-checked | Keep; verify the three outcomes |
| G6.interact | VALID wired, CP-12.1/13.2/14.3 | KC-01..07, AR-01..05, EX-01..03, CL-01..02 (CheckInCard sends in-app; prototype check-in opens a WhatsApp chat) | Keep; record send-channel difference |
| HolidaysCard.interact | ALIGNED (not string-compared), CP-6.4 | HD-01..03, 07 | Keep |
| MakeupCard.interact | PARTLY, CP-11.4 | MK-01..08; prototype states Eligible, Requested, Proposed...; eligibility is open D-11 | Keep; verify states |
| MessageThread.interact | ALIGNED, CP-12.2 | MS-01..08 | Keep |
| MonthlyReportStages.test | ALIGNED extra, CP-9.2 | CC-09c/d | Keep |
| NeedsYou.test | PARTLY, CP-7.1 | AC-01..18; two of eight queues; wording as in locked specs | Add other queues |
| Plus4Cards.test | PARTLY, CP-4.1/4.2/6.1/10.5/11.1 | CP-01/02/09/12/07/08, MW-02..06, FP-01..05 ("Nothing is saved" helper; prototype has dated fee-plan versions); unwell closed-button case is safe | Keep; add fee-plan version tests |
| QuickStartGate.test | PARTLY, CP-2.1 | QS-01/02/06; prototype also asks Type and "Day and time" | Keep; add fields |
| RepeatClassesCard.interact | ALIGNED (not string-compared), CP-6.3/6.4 | RC-01..08, HD-04/05 | Keep |
| ReportsCard.interact | UNWIRED, CP-13.2 | RP-01/04/05 | Finding 3 |
| SafetyAndReactions.test | PARTLY, CP-2.2/7.2 | SN-03 single private note against prototype card (contact, health, pick-up; coach and assigned staff); PR-01/05/11 Parent | Keep privacy; add card fields |
| Spotlight.test | VALID extra, CP-7.1 | M2-18 | Keep |
| StaffAssistant.interact | PARTLY with D-15 gap, CP-13.1 | ST-R1/R3/R6/R8 | Finding 2 |
| SupportCasesCard.interact | PARTLY, CP-14.1/14.2 | SC-01..07; prototype categories and urgency, "Not an emergency service... call 112" | Verify those strings |
| TeachingPathCard.test | PARTLY, CP-3.2 | TP-14..16; prototype starts with a four-question talk or a sample | Keep |
| TrialEnrolment.interact | PARTLY, CP-5.2..5.4 | TE-01..07 on TrialRequestsCard; prototype states Requested..Enrolled | Keep; verify state names |
| TrialRequestsCard.interact | PARTLY, CP-5.1/5.4 | TR-RV, TR-RV2; prototype has a separate waitlist offering one seat at a time | Keep |
| UnwellCard.interact | PARTLY, CP-11.1 | UN-RV: failed notices survive a partial cancel (mock notifyFamilies) | Keep retry; adapt to the send decision in finding 1 |
| VenueCards.interact | ALIGNED (not string-compared), CP-6.2/11.3 | VR-01/05/07 | Keep |
| VisitorRequests.interact | PARTLY, CP-4.2 | VT-01..07; prototype also offers "Join the waitlist" when no seats | Add waitlist cases |
| coach-palette.test | ALIGNED | RS-1..3; pastels, contrast, Parent isolation; values hardcoded | Read tokens from 0.css and compare with coachColors |
| useTheme.test | VALID infra | provider and default palette | Keep |

## e2e specs
Rows marked "tabs" use the Feedback, Profile or Listing tab, or aria-selected, and need the navigation realignment; their behaviour assertions stay.

| File | Verdict, steps | Evidence | Recommendation |
|---|---|---|---|
| attendance-correction | ALIGNED, CP-7.3 | EX-E2E-01, HIST-E2E-01..04; "Mark all present" is in the prototype (as "Mark all present, then change exceptions") | Keep |
| attendance-patterns | PARTLY, CP-12.1 | AP-01/02/10/12/13; asserts 'Your teaching workspace' | Change anchor only |
| auth | VALID, CP-1.x | includes Parent recovery and Coach recovery intent; sign-out through support menu | Keep; realign Coach entry point |
| child-progress-timeline | VALID Parent | CT-01..04 | Keep |
| class-announcements | PARTLY, CP-12.3 | CA-01/02/03/05/06/08; no recipient-count check. Prototype shows guardian count, unconnected children, refuses changed list, retries failed only | Add those tests |
| class-lifecycle | ALIGNED, CP-11.2/13.3 | CAN-E2E-01..03, INS-E2E-01..03 | Keep |
| class-reminders | ALIGNED extra | CR-02..04 | Keep |
| class-safety | PARTLY, CP-7.2 | SC-01..03 | Add card fields |
| class-share | PARTLY, CP-7.4/8.1 | AC-01..11, widths, a11y, regression; D-C1..D-C6 are AI-drafted | Keep; check against sharekit (group recap without names, one family at a time) |
| classes | PARTLY (tabs, stats), CP-7.3/11.2 | "attendance draft survives restart; saving it updates actual Today figures" asserts '1 classes have an attendance save.' | Keep data truth; re-express on prototype stats |
| coach-page | PARTLY (tabs), CP-4.1/4.2 | CP-01..14; 'Listing' tab at line 37 | Change entry only |
| coach-parent-journey | PARTLY, CP-8/12 and Parent | review, share, connect, sibling and sign-out cases; 'Feedback' wording | Keep |
| coach-priority | PARTLY (tabs), CP-6/7/8.4 | batch and class, attendance to feedback, WhatsApp confirmation | Keep |
| coach-workflows | PARTLY (tabs: Feedback), CP-3/10 | roster, fees, photos, retry | Keep |
| end-of-day-queue | PARTLY (tabs), CP-7.1 | EQ-01/03/05/06; EQ-02/03 expects Feedback aria-selected; 'Your teaching workspace' | Realign |
| fee-receipts | ALIGNED, CP-10.2 | FR-01/02/08/10 | Keep |
| fee-reminders | PARTLY, CP-10.4 | FRM-04..06; prototype offers a tone choice and says sending cannot be confirmed | Add those |
| feedback | ALIGNED (action notices), CP-7.3 | correction needs a reason (D-15) | Keep |
| fees | ALIGNED, extras, CP-10 | partial payment, reversal, void, retry, TEST exclusion | Keep |
| foundation | CONFLICT (navigation), infra | "native component shell supports all five destinations without fake records" loops Schedule, Feedback, Students, Fees; the other three diagnostics tests are VALID | Change tab list; keep no-fake-data |
| monthly-report | ALIGNED extra, CP-9 | MR-09/10/13, CC-04..11 | Keep |
| needs-you-fees | PARTLY (tabs state), CP-7.1 | AC-02/03/10/11/12 old wording | Realign wording |
| observations | PARTLY (tabs), CP-8.3 | "one tap saves reviewed student feedback privately and enables sharing without another save approval": private save is compatible; sharing stays reviewed | Keep; add exact-recipient count |
| parent-attendance | VALID Parent | unrecorded, excused, late response | Keep |
| parent-connections | VALID Parent, CP-5.5 | PAR-CON-01..05 | Keep |
| parent-feedback | PARTLY (tabs), CP-8.3/8.4 | consent, retry, reviewed handoff | Keep |
| parent-identity | VALID, CP-5.5 | wrong email, reject, missing update | Keep |
| parent-notification-badge | VALID Parent | NB-01/02/03/05 | Keep |
| parent-quick-signals | VALID, CP-7.1 extra | QS-01..09 | Keep |
| parent-reactions | VALID Parent | PR-01..06 | Keep |
| parent-workspace | VALID Parent plus Coach linking | 'Parent password recovery...' and others; Coach steps use 'Write feedback for parents' quick action | Keep; realign that entry |
| provider-revoke | PARTLY (tabs: Profile) | admin revoke with reason | Change entry |
| prototype-visuals | CONFLICT (Coach), VALID (Parent) | VIS-01, VIS-02, VIS-04 coach part | See section above |
| quick-start | PARTLY, CP-2.1 | QS-01..06; 'Your teaching workspace'; extra fields in prototype | Realign anchor; keep nobody-pre-marked |
| roster-lifecycle | ALIGNED extra, CP-12.5 | RST/END-E2E | Keep |
| roster-scan | ALIGNED, CP-2.1 | review before any save | Keep |
| roster | ALIGNED, CP-2.4/13.3 | CRUD, retry, unsaved guard | Keep |
| safety-notes | PARTLY, CP-2.2 | SN-01..09 | Keep privacy and failure cases; add card fields |
| schedule-changes | PARTLY, CP-6.4 | SC-01/02/04/07, SN-06; automatic family notice (founder 28 Nov supports delivery; prototype cancel has a separate notice step) | Keep; record the decision |
| signal-attendance | ALIGNED extra, CP-7.3 | SA-07..10, nothing saved automatically | Keep |
| smart-defaults | ALIGNED extra with caveat, CP-7.3 | SD-09..11 fill only on tap; HC-06 | Keep; nobody pre-marked remains |
| teaching-path-parent | VALID, CP-3.3 | TP-20/22 | Keep |
| teaching-path | PARTLY, CP-3.1/3.2 | TP-02..32; prototype guided talk and samples | Add those |
| trial-requests | PARTLY, CP-5 | TR-01..06; "New request", "Waitlisted (number n)" | Verify names and one-offer rule |
| web-push | VALID extra, CP-12.3 | WPN-01..07; posts an announcement from Today | Keep; add recipient preview |
| week-fees-unwell | CONFLICT for UN-02/03; otherwise PARTLY (other cases), CP-6.1/10.5/11.1 | Finding 1. MW-01, UN-01/04/10, retry cases stay. FP-01/05/06 differs from plan versions | Finding 1 |
| workspace-entry | VALID | role signup and space switching; uses 'Create a batch' quick action | Keep; realign entry |

## e2e/support (infrastructure, all VALID)
| File | Notes |
|---|---|
| backend.ts | Enforces correction reason (line 154) and cancel reason (140). Many tables return [] (242-243), so Today queues can look empty by fixture. Writes login screenshots to /tmp (293) |
| classMediaBackend.ts | Consent and media fixture |
| feesBackend.ts | Live and test payments, lost response |
| parentBackend.ts | Parent, connection and signal fixture |
| photosBackend.ts | Private photo fixture |
| providerBackend.ts | Profile and listing; published is not public |
| time.ts | soonToday helper |

## qa/lab
| File | Verdict | Evidence and recommendation |
|---|---|---|
| README.md | PARTLY | Describes Today to Feedback journeys and checks "against PRD / contract"; point Coach checks at Coach Plus |
| personas.mjs | VALID infra | Fixed seed, fictional data, independent Needs-you oracle |
| persona-db.test.ts | VALID database | DB-01..18, 99; isolation with sanity guards. DB-16 re-implements the query in SQL, so it does not execute src/today/service.ts despite its title |
| persona-journeys.spec.ts | CONFLICT (QA-LAB-UI-02), PARTLY (UI-01) | UI-02 loops five old tabs, requires 'Your teaching workspace' and bans "Meera" (the prototype's sample user, fine as a fake-data guard only). UI-01 uses PRD wording and 'All caught up'. Realign tabs and anchors; keep no-fake-data and no-duplicate checks |
| qa-probes.spec.ts | PARTLY | LOAD, ERR, PRIV, KBD, 320, SCALE, SWITCH, A11Y, PERF, XSS are good risk probes. QA-NY-FONT only compares two app elements (still valid after a font change). "QA-A11Y Coach Feedback" and QA-NY-KBD use old names |
| playwright.lab.config.ts | VALID infra | |
| vitest.lab.config.mts | VALID infra | |
| summarize.mjs | VALID infra | |

## Missing coverage (from the prototype parts read)
Five-tab navigation and role-hidden Fees; Today stat definitions; the other Needs-you queues; exact-recipient preview for updates and announcements; unwell notices without a health reason and opened one group at a time; attendance corrections limited to the coach on the assistant path; dated fee-plan versions; reminder tone; the visitor waitlist.
