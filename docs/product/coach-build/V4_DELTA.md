# V4_DELTA — v4 prototype vs current build (phase V0)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Date 4 Dec 2026. Branch `ai/v4-v0-audit` (parent `MM/development`, start SHA 3673597). Docs only; no source changed.
Method: module mapping is by directory and file names, existing-test mapping by grep. Neither was run line by line; each row is verified when its phase starts (Feature Contract step). Test results are not claimed here.

Counts: 94 v4 views (6 new in v4: speak, families, pview, upi, stories, journeys), 103 features (A7 B6 C6 D12 E7 F18 G6 H6 I9 J8 K5 L4 M7 N2, reconciles to `06-feature-list.md`), 46 scenarios (reconciles to `05-scenarios.md`).
WhatsApp child hand-offs: the literal `wa.me` appears in 2 src files (`src/classshare/plan.ts`, `src/observations/whatsapp.ts`); 16 src files mention WhatsApp in some form. V1 sizes its static test from a fresh grep of both patterns. Rows below that cite other files for WhatsApp are mention-based, not confirmed `wa.me` links.

## 1. Views

| View | v4 purpose | Repo module | Difference | Act | CP IDs | Ph |
|---|---|---|---|---|---|---|
| welcome | Sign in | src/auth/AuthGate.tsx | v4 look, wrong/unverified messages | M | A1 | V1 |
| signup | Create account, 15+ char pw | src/auth/AuthGate.tsx | pw rule/copy, leaked-pw check | M | A1 | V1 |
| checkmail | Verify email, 60 s resend, other device | src/auth/AuthGate.tsx | resend timer, other-device state | M | A2 | V1 |
| academy | Create workspace (name, academy, INR, tz) | src/onboarding/CoachSetupCard.tsx | copy; one-academy guard | M | A6,A7 | V1 |
| forgot | Request reset | src/auth/AccountSettings.tsx | verify exists | M | A3 | V1 |
| recoversent | Reset email sent | src/auth/ | likely absent screen | N | A3 | V1 |
| newpw | Set new password | src/auth/ | verify | M | A3 | V1 |
| changepw | Change password in settings | src/auth/AccountSettings.tsx | copy | M | A3 | V1 |
| noconnect | Offline/reconnect honest state | src/ErrorBoundary.tsx, src/deviceStorage.ts | no dedicated screen | N | M7,A4 | V1 |
| today | Next class, needs-you, tiles, wrap-up | src/today/ (Spotlight, NeedsYou, TodayTiles) | v4 layout, families ring, held-update queue | M | M1,L4,E6,F17 | V4 |
| stale | Children needing feedback list | src/learning/feedbackContext.ts | none/partial UI | N | F1,F14 | V2 |
| metric | Metric definition and source | src/today/todayTiles.ts | definition screen | M | L4 | V4 |
| students | Roster list | src/roster/RosterScreen.tsx | lifecycle chips, families status | M | C1,C4,G3 | V3 |
| batches | Batch list | src/classes/ClassesScreen.tsx | capacity/archive | M | C2 | V4 |
| batch | Batch detail | src/classes/ClassesScreen.tsx | v4 tabs | M | C2 | V4 |
| batchedit | Edit batch | src/classes/ | verify | M | C2 | V4 |
| student | Child story/detail | src/roster/ProfileCards.tsx | timeline of stage, attendance, updates, fees | M | C6,C1 | V7 |
| approvals | Parent claim approvals | src/parent/ParentConnectionApprovals.tsx | v4 copy, disconnect | M | G2 | V3 |
| leave | Leave a batch with end date | src/roster/lifecycle.ts | verify UI | M | C5 | V6 |
| transfer | Transfer child | src/roster/lifecycle.ts | verify UI | M | C5 | V6 |
| addbatch | Add child to batch | src/roster/RosterScreen.tsx | verify | M | C2 | V4 |
| stuedit | Edit child | src/roster/RosterScreen.tsx | fields | M | C1 | V4 |
| import | Roster from register photo | src/onboarding/ScanRosterScreen.tsx | row-by-row check | M | C3 | V4 |
| schedule | Schedule list/week | src/classes/ClassesScreen.tsx | v4 layout | M | D1 | V4 |
| classadd | One class + overlap warning | src/classes/ClassesScreen.tsx | warning | M | D1 | V4 |
| repeat | Repeating preview, no duplicates | src/classes/RepeatClassesCard.tsx | verify | M | D2 | V4 |
| holidays | National + own dates | src/holidays/HolidaysCard.tsx | verify | M | D3 | V4 |
| class | Class detail/cancel/restore | src/classes/ClassesScreen.tsx, cancel.ts | notice state "families not told" | M | D4-D8 | V4 |
| resched | Reschedule keeps old time | src/classes/ | verify | M | D4 | V4 |
| makeups | Make-up flow | src/classes/MakeupCard.tsx | verify | M | D10 | V4 |
| attend | Take attendance, nobody pre-marked | src/classes/ClassesScreen.tsx | v4 layout | M | E1 | V4 |
| attview | Saved attendance | src/classes/history.ts | verify | M | E1 | V4 |
| correct | Correct mark with reason | src/classes/AttendanceCorrection.tsx | verify | M | E2 | V4 |
| post | Typed update, audience review | src/observations/ObservationsScreen.tsx | v4 copy, versions | M | F8 | V4 |
| updates | Updates list, publish states | src/observations/ObservationsScreen.tsx | states | M | F9 | V4 |
| update | Update detail/revise/remove | src/observations/ | verify | M | F8,F9 | V4 |
| wa | WhatsApp child message (v3) | src/observations/WhatsAppReview.tsx, whatsapp.ts | child content via WhatsApp banned in v4 | R | F6 | V1 |
| parent | Parent preview (v3) | src/observations/ParentModuleReview.tsx | superseded by pview | R | G6 | V3 |
| trials | Trial queue | src/trials/TrialRequestsCard.tsx | wa.me link | M | J1,J2 | V6 |
| trialnew | Add trial | src/trials/ | verify | M | J1 | V6 |
| trial | Trial detail accept/decline | src/trials/ | 48 h hold | M | J2 | V6 |
| convert | Convert to enrolment | src/trials/ | parent confirm, invite | M | J3,G5 | V6 |
| messages | Inbox | src/messages/ (inbox.ts) | v4 look | M | H1 | V4 |
| thread | In-app thread, delivery states | src/messages/MessageThread.tsx, CoachThread.tsx | remove wa link | M | H1,H6 | V4 |
| announce | Announcement, retry failed | src/today/CoachAnnounce.tsx | verify | M | H3 | V4 |
| followups | Follow-up queue | src/followups/FollowupsCard.tsx | verify | M | H5 | V4 |
| fees | Fees overview | src/fees/FeesScreen.tsx | WhatsApp receipt, UPI | M | I1,I2 | V5 |
| inv | Invoice detail, part pay | src/fees/FeesScreen.tsx | I-paid/confirm | M | I4,I5 | V5 |
| reverse | Reverse receipt | src/fees/ | verify | M | I5 | V5 |
| invnew | Monthly invoices preview | src/fees/ | verify | M | I2 | V5 |
| plan | Fee plan versions | src/fees/FeePlanCard.tsx | verify | M | I1 | V5 |
| matching | Reconciliation | none | absent | N | I9 | V5 |
| profile | Provider profile | src/provider/ProviderProfileScreen.tsx | verification states | M | B1,B2 | V6 |
| listing | Listing preview not publish | src/provider/ListingScreen.tsx | verify | M | B3 | V6 |
| staff | Staff list | src/staff/AssistantsCard.tsx | roles | M | L1,L2 | V6 |
| sinvite | Invite staff | src/staff/inviteLink.ts | verify | M | L1 | V6 |
| member | Staff member/handover/suspend | src/staff/ | handover | M | L1,L2 | V6 |
| reports | Reports + export | src/reports/ReportsCard.tsx | formula guard | M | L3 | V7 |
| more | Menu | src/ui/menuRows.ts | v4 rows; wa mention | M | M1 | V1 |
| activity | Activity history | none (audit via src/classes/history.ts only) | owner audit view | N | M3,K4 | V8 |
| settings | Settings/account/data | src/settings/DataRequestsCard.tsx, src/auth/AccountSettings.tsx | export, closure | M | M2,M5,M6 | V8 |
| problem | Report a problem, scrubbed | src/support/ | verify | M | M4 | V8 |
| support | Support and safety cases | src/support/SupportCasesCard.tsx | urgent path | M | K5,H2 | V8 |
| casenew | Open case | src/support/ | verify | M | K5 | V8 |
| case | Case detail | src/support/ | verify | M | K5 | V8 |
| paths | Teaching paths list | src/teachingpath/TeachingPathCard.tsx | verify | M | F10,F13 | V7 |
| talk | Capture path by 4 spoken questions | src/teachingpath/ | speech | M | F10 | V7 |
| path | Edit/approve path, guard | src/teachingpath/ | promise guard | M | F11 | V7 |
| pathparent | Parent view of path | src/parent/ParentApp.tsx | verify | M | F12 | V7 |
| wrap | Class wrap-up | src/today/CoachWrapUp.tsx | verify | M | E3,E4 | V4 |
| sharekit | Class share kit (v4: no child content, group recap no names) | src/classshare/ClassCloseKit.tsx, plan.ts | wa.me child text must go | M | B5 | V1 |
| infosheet | Class info sheet | src/classshare/ | verify | M | D12 | V4 |
| safety | Safety glance at class start | src/safety/ClassSafetyCard.tsx | verify | M | E5,K1 | V4 |
| scard | Safety card per child | src/safety/SafetyCardForm.tsx | private notes | M | K1,K2 | V4 |
| cards | Monthly child cards list | src/reports/MonthlyReportCard.tsx | in-app only | M | F14 | V7 |
| card | Child card approve/withdraw (v4: in-app, no WhatsApp) | src/reports/monthlyReport.ts | WhatsApp share to be removed | M | F14 | V1 |
| quick | Quick start one class | src/quickstart/QuickStart.tsx | verify | M | A5,E3 | V4 |
| quickdone | Quick start done | src/quickstart/ | verify | M | A5 | V4 |
| classpage | Class Page editor, off switch | src/coachpage/CoachPageCard.tsx | verify | M | B4,B6 | V6 |
| visitor | Visitor requests from page | src/visitors/VisitorRequestsCard.tsx | wa.me | M | J5 | V6 |
| waitlist | Waitlist, fair seat offer | none | absent | N | J4 | V6 |
| myweek | Multi-venue week | src/today/MyWeekCard.tsx | verify | M | N1 | V6 |
| venues | Venue notes, 45-day warning | src/classes/VenueCards.tsx | verify | M | D11,N2 | V6 |
| unwell | I cannot teach today | src/classes/UnwellCard.tsx | verify | M | D7 | V4 |
| feetypes | Packs, terms, camps | src/fees/FeeV3.tsx | records only | M | I8,J7,J8 | V7 |
| remind | Fee reminder tones | src/fees/reminder.ts | WhatsApp allowed, non-child | M | I7 | V5 |
| checkins | Kind check-in after 2 missed (in app) | src/checkins/CheckinsCard.tsx, service.ts | wa.me in service | M | H4 | V1 |
| journeys | 26 tours | none (prototype-only; maps to tests/e2e) | not an app screen | N (test harness only) | all | V8 |
| stories | 5 children's stories | none | prototype-only, drives e2e | N (test) | C6 | V8 |
| speak | Voice feedback, split by child, approve | none (src/observations/ has text only) | record, transcribe adapter, splitter, name guard, retention | N | F1-F7 | V2 |
| families | Families ring, per-batch list, held updates | none (roster/ParentLinkCard.tsx partial) | ring, held 30 d | N | G3,G4 | V3 |
| invite | Invite parent link/QR, no child content | src/roster/ParentLinkCard.tsx | copy, QR, re-invite | M | G1,G5 | V3 |
| pview | What this parent sees | src/observations/ParentModuleReview.tsx (partial) | rebuild | M | G6 | V3 |
| upi | UPI link set once, I paid, coach confirms | none | upi://pay, idempotent confirm | N | I3,I4 | V5 |

Note: the 94 total includes post-header duplicates counted once. Views sharing a name redefined later (today, more, journeys, sharekit, update, checkins, card) are one row each.

## WhatsApp / wa.me hand-offs in src (remove or confine to non-child)
| File | Finding | Action |
|---|---|---|
| src/observations/whatsapp.ts (wa.me/<number>?text=) + WhatsAppReview.tsx | per-child feedback via WhatsApp | remove (V1) |
| src/classshare/plan.ts (wa.me/?text=) + ClassCloseKit.tsx | class share text; keep only if no child names | audit/modify (V1) |
| src/checkins/service.ts, CheckinsCard.tsx | check-in text over WhatsApp | switch to in-app (V1) |
| src/reports/monthlyReport.ts, MonthlyReportCard.tsx | monthly child card via WhatsApp | remove (V1) |
| src/fees/FeesScreen.tsx (receipt/reminder, 12 refs) | receipt carries child/amount; reminder allowed non-child | receipt: in-app; reminder keep (V5) |
| src/trials/TrialRequestsCard.tsx, src/visitors/VisitorRequestsCard.tsx | reach-out to prospects (child name?) | review, keep non-child (V1/V6) |
| src/messages/MessageThread.tsx, roster/RosterScreen.tsx, observations/ObservationsScreen.tsx, ParentModuleReview.tsx, ui/menuRows.ts | mentions/links | audit (V1) |
| src/privacy/childContentChannels.ts | flag already false (founder 4 Dec) | keep as gate |


## 2. Features
| Group | Count |
|---|---|
| A Account | 7 |
| B Profile/page | 6 |
| C Children | 6 |
| D Schedule | 12 |
| E Class day | 7 |
| F Feedback | 18 |
| G Families | 6 |
| H Messaging | 6 |
| I Money | 9 |
| J Trials | 8 |
| K Safety | 5 |
| L Staff/insights | 4 |
| M Account/data | 7 |
| N Multi-venue | 2 |
| **Total** | **103** (7+6+6+12+7+18+6+6+9+8+5+4+7+2 = 103, matches) |

## 3. Scenarios S-01 to S-46
| ID | Title | Existing test | Gap | Phase |
|---|---|---|---|---|
| S-01 | Weak/leaked password refused | tests/auth.test.ts; e2e/acceptance/login-signup-password-rules.spec.ts | Verify exact message and no account created; leaked-password check path | V1 |
| S-02 | Unconfirmed sign-in message, 60s resend | e2e/acceptance/login-signin-verification.spec.ts | 60s resend limit and other-device link not signing in unproven | V1 |
| S-03 | Quick start creates batch/children/class once | tests/quick-start.test.ts; tests/quick-start-wiring.test.ts; tests/component/QuickStartGate.test.tsx; e2e/quick-start.spec.ts | Double-tap idempotency and 'today's class' creation need check | V6 |
| S-04 | Unreadable register photo, no guessing | tests/roster-scan-model.test.ts; tests/roster-scan-handler.test.ts; e2e/roster-scan.spec.ts | Blank age stays blank and typed-names fallback assertions unconfirmed | V6 |
| S-05 | Spoken answers to draft path, hidden until approved | none | Whole voice-to-path flow absent; no test | V7 |
| S-06 | Promise language refused on stage approval | none (tests/teaching-path*.test.ts cover paths, not promise screening) | 'reads as a promise' screening rule untested | V7 |
| S-07 | Unapproved profile: Class Page preview only | tests/coach-page.test.ts; tests/coach-page-database.test.ts; e2e/coach-page.spec.ts | Share-blocked-until-approved assertion to confirm | V6 |
| S-08 | Page text refuses flat number/phone/child names | tests/coach-page-text-screening-candidate.test.ts; tests/coach-page.test.ts | Child-name refusal and 10-digit phone boundaries to confirm | V6 |
| S-09 | 48h seat hold, competing accepts, expiry | tests/trial-enrolment.test.ts; tests/trial-guards.test.ts; tests/trial-requests.test.ts | 48h hold, last-seat race and expiry release missing at DB level | V6 |
| S-10 | Propose time, no reply, Expired, closed locks | tests/trial-requests.test.ts; tests/component/TrialRequestsCard.interact.test.tsx; e2e/trial-requests.spec.ts | Expiry transition and block of actions on closed request | V6 |
| S-11 | Same-name enrol warns, never merges | tests/trial-guards.test.ts; tests/component/TrialGuards.interact.test.tsx | Parent confirmation step missing | V6 |
| S-12 | Waitlist offer to oldest, one at a time | tests/trial-enrolment.test.ts; tests/component/TrialEnrolment.interact.test.tsx | Decline/no-reply removal and single-offer rule | V6 |
| S-13 | Invite claim, approve, wrong-child rejected | tests/parent-identity-database.test.ts; e2e/parent-connections.spec.ts; e2e/parent-identity.spec.ts | Wrong-child claim shows nothing; coach approval step | V3 |
| S-14 | Held update up to 30 days, none after disconnect | tests/parent-database.test.ts (partial) | 30-day hold, delivery on connect, post-disconnect none | V3 |
| S-15 | Repeating schedule preview, skip holidays, idempotent retry | tests/repeating-classes.test.ts; tests/holidays.test.ts; tests/component/RepeatClassesCard.interact.test.tsx | Retry no-duplicate and rule-change requires new preview | V4 |
| S-16 | Private lesson clash / venue travel warning | tests/my-week.test.ts; tests/schedule-overview-service.test.ts | Under-30-min venue gap, cross-academy data exclusion | V4 (also G6) |
| S-17 | Attendance: none pre-marked, unmarked list, stale roster, single save | tests/workspace-attendance.test.ts; tests/g6-rules.test.ts; tests/component/G6.interact.test.tsx | Roster-change review prompt and double-save refusal | V4 |
| S-18 | One-minute class, 3 longest-unnoticed, absent excluded | tests/spotlight.test.ts; tests/component/Spotlight.test.tsx; tests/component/ClassCloseKit.interact.test.tsx | Other-child-name note refusal | V4 |
| S-19 | Offline save keeps unsent draft | none | No offline queue/draft test | V4 |
| S-20 | Voice feedback happy path, four updates | tests/feedback-journey.test.ts; tests/workspace-feedback.test.ts (text feedback only) | Voice capture, drafts per child, family-only visibility | V2 |
| S-21 | Shared first name, needs assigning, approve blocked | none | No name-collision handling test | V2 |
| S-22 | Nickname/unknown name unassigned | none | Name matching untested | V2 |
| S-23 | Cross-child mention refused | none | Remove-Aarav refusal absent | V2 |
| S-24 | Transcription failure retry, 24h audio retention | none | Retry, retention, deletion absent | V2 |
| S-25 | 180s recording auto-stop | none | Limit untested | V2 |
| S-26 | Photo without consent blocks publish | tests/class-media.test.ts; tests/photos.test.ts | Per-child block with reason in feedback publish | V2 |
| S-27 | Monthly card thin month, approval withdrawn on change | tests/monthly-report.test.ts; e2e/monthly-report.spec.ts; tests/component/MonthlyReportCard.failclosed.interact.test.tsx | Thin-month wording, withdrawal on record change | V7 |
| S-28 | Home practice from ticked skills only | none | No test | V7 |
| S-29 | UPI amount, I paid, single receipt on double confirm | tests/fee-receipts.test.ts; e2e/fee-receipts.spec.ts; tests/fees-database.test.ts | I-paid parent tap; double-confirm idempotency | V5 |
| S-30 | Part payment, receipt reversal, reason required | tests/fee-receipts.test.ts; tests/fees-v3.test.ts | Reversal keeps original, balance recalculated | V5 |
| S-31 | Dispute, credit note cap, void rule | tests/fee-disputes-candidate.test.ts | Credit note limit and void-only-when-reversed | V5 |
| S-32 | Follow-up cannot close with balance | tests/followups.test.ts; tests/component/FollowupsCard.interact.test.tsx | Balance-blocks-close rule | V5 |
| S-33 | Cannot teach today cancels all, no health reason | tests/unwell-notice.test.ts; tests/component/UnwellCard.interact.test.tsx; e2e/week-fees-unwell.spec.ts | One-action cancel, notices await send | V1 |
| S-34 | Rain cancel, notice not yet sent, restore no duplicate | tests/cancel-reason.test.ts; tests/schedule-notice.test.ts; e2e/class-lifecycle.spec.ts | Restore idempotency, in-app send once | V1 |
| S-35 | Make-up request/propose/accept, full class refused | tests/makeup-classes.test.ts; tests/component/MakeupCard.interact.test.tsx | Original absence unchanged | V4 |
| S-36 | Hall rental ends within 45 days warns | tests/venue-reschedule.test.ts; tests/component/VenueCards.interact.test.tsx | 45-day rental-end warning | V6 |
| S-37 | Missed 2 classes check-in, dismiss hides | tests/checkins.test.ts; tests/component/CheckinsCard.interact.test.tsx | In-app send, dismiss | V4 |
| S-38 | Block/report parent message, private case | tests/parent-messages.test.ts; tests/support-cases.test.ts; tests/component/SupportCasesCard.interact.test.tsx | Block and report independent triage | V4 |
| S-39 | Announcement counts, send once, retry failed only | tests/class-announcements.test.ts; e2e/class-announcements.spec.ts | Unconnected count and failed-only retry | V4 |
| S-40 | Assistant limited to first-time attendance | tests/staff-assistant-rules.test.ts; tests/staff-assistant-database.test.ts; tests/component/StaffAssistant.interact.test.tsx | Deny correct/fees/messages at DB | V6 |
| S-41 | Child leaves, parent access ends, restore no re-enable | tests/roster-lifecycle.test.ts; e2e/roster-lifecycle.spec.ts; tests/enrolment-pause-database.test.ts | Parent-access cutoff and restore | V3 |
| S-42 | Camp with kit fee separate lines, cancel notifies | none | Camps absent | V7 |
| S-43 | Problem report scrubbing | tests/diagnostics.test.ts (partial) | Scrub emails/phones/names/tokens, coach review | V8 |
| S-44 | Safeguarding alert failure shows call now | tests/safety-flags.test.ts; tests/safety-flags-database.test.ts; e2e/safety-notes.spec.ts | Alert-failure fallback, emergency notice | V8 |
| S-45 | Data export and closure request verification | tests/data-requests.test.ts; tests/account-closure-candidate.test.ts; tests/component/DataRequestsCard.interact.test.tsx | Verify-before-delete and retention | V8 |
| S-46 | Unsent drafts locked 7 days, sign-out warnings | e2e/auth.spec.ts (sign-in/out only) | Draft lock, per-device warning, sign out everywhere | V1 |

Notes: S-16 also G6; S-05, S-06, S-27 are in G7 and S-03..S-12 in G6; phases show the first gate needed. Gate mapping from the brief.

## 4. Founder questions (real product decisions; work continues on the recommended default, PROVISIONAL)
1. Fee receipts and reminders name a child and amount: in-app only (Recommended, matches the privacy decision) or WhatsApp allowed?
2. Trial or visitor reach-out to a not-yet-enrolled child: child name allowed on WhatsApp? Default: no name, in-app or generic text only.
3. Held updates expire at 30 days: delete (Recommended) or keep for the coach only?
4. Assistant role (S-40) is not in the v4 role selector: confirm the assistant scope. Default: as pack 08.
Resolved by earlier founder decision, not asked: free transcription adapter (DEBT-17 parked, fake transcriber used).

## 5. Deltas found while building (open; each becomes a task when scheduled)
| ID | Where | Gap | Why not built now | Size | Ph |
|---|---|---|---|---|---|
| D-K5-ALERT | support / CP-K5 (S-44) | No server-side alert to the case owner for an urgent safeguarding case. Since #273 the app fails closed: every urgent case shows "Call them now. In immediate danger, call 112." with "Send alert again" (rpc `alert_case_owner`, which does not exist yet, so a retry reports a failure). | Needs four parts: (1) coach-side browser push sign-up (no coach UI exists; push today is parent-only, `src/parent/push.ts`, table `push_subscriptions`); (2) SECURITY DEFINER `alert_case_owner(target_case)` with `search_path=''` that records an alert row (owner/staff of the academy, urgent and open cases only, fail closed); (3) a `notify-batch` action that pushes only the fixed content-free payload ("New update from your coach", A8, `src/contracts/notificationPayload.ts`) to the academy owner's browsers and reports sent/failed; (4) the client turning that answer into `alert: 'sent' \| 'failed'`. Larger than about 2 hours and part (1) touches Today/App owned by lane L1 (P70). **Update 5 Dec (P76-2):** server part done as an in-app owner notice instead of push (PROVISIONAL): candidate `202612051880_support_case_owner_alert.sql`, applied to `parentplus-dev` (`alert_case_owner`, `mark_owner_notice_read`, `open_support_case_v2`, table `owner_notices`). Remaining: (a) Today owner-notice mount (L1, P70); (b) client switch to `open_support_case_v2` (changes SC-01/SC-10 assertions, so a contract PR via P45); (c) push later, if wanted. | ~1 day, 2 lanes | V8 |
| D-V7-CARD-HOME | card / CP-H (S-27) | **PROVISIONAL, accept recommended (pending founder acceptance), P98 6 Dec.** In v4 the card is its own screen opened from "<Month> child cards"; the app opens the same card inside the list (Menu → Child cards, built 6 Dec) and also keeps it inside the student profile. Options: (1) **accept both entry points (Recommended: no lost path, same card component)**, (2) list only, (3) profile only | Reversible; both mount `ChildCardPanel` | S | V7 |
| D-V7-CARD-TOPICS | card / CP-H (S-27) | **PROVISIONAL, accept recommended (pending founder acceptance), P98 6 Dec.** v4 shows "What the class worked on while <child> was there" filled from class topics; the app shows the heading with "Not recorded" because class topics per session are not stored. Options: (1) **accept "Not recorded" until class topics exist (Recommended: honest, no invented content)**, (2) hide the section, (3) build per-session topics now (new data model) | Needs a per-session topic record that no wave has scheduled | M | V7 |
| D-V7-CAMP-PACKS | feetypes / CP-J7 (S-42) | **PROVISIONAL, accept recommended (pending founder acceptance), P98 6 Dec.** v4 marks per-child packs and terms as "proposed"; the app's "Packs, terms and camps" page has camps only and says packs and terms are not built. Options: (1) **accept camps only (Recommended: v4 itself marks the rest proposed)**, (2) build packs and terms now | v4 status "proposed"; money moves outside the app | M | V7 |
| D-V7-PARENT-CARDS | parent app / CP-H (S-27) | **PROVISIONAL, accept recommended (pending founder acceptance), P98 6 Dec.** There is no parent screen that reads `child_cards` yet; the family receives the sent card as an in-app update (a dated snapshot, DECISIONS_LOG 6 Dec) and RLS already allows the linked parent to read approved cards. Options: (1) **accept the in-app update as the parent view for now (Recommended: one place for the family, no second copy)**, (2) build a parent child-cards screen now | Not in v4 parent views; G7 can pass on the update path | S | V7 |
