# Feature map: Coach and Shared sub-features

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product. Screens, flows, copy and priorities here are history; the rows that say where code and tests live still apply.

Status as in `docs/product/PRD_STATUS_MAP.md` (4 Dec 2026). "Gap" is what stops it being Built and tested. Code paths are directories or files to start from; confirm before editing. PRD section = `PRD.md` heading of the same ID. Tasks are in the wave files.

## Coach C1 to C11
| ID | Status | Code | Tests today | Migrations | Gap to close | Wave and tasks |
|---|---|---|---|---|---|---|
| C1.1 Sign-in | Partial | `src/auth/*` | `tests/auth.test.ts`, `login-verified-email-candidate.test.ts`, `e2e/auth.spec.ts` | `202611270022_verified_email_gate` | Recovery flow and real email delivery not run; lockout and retry behaviour; I-10 sign-in method decision | W4-T7 |
| C1.2 Profile and verification | Partial | `src/provider/*`, `src/onboarding/*` | `provider-verification-database.test.ts`, `provider-listing-database.test.ts` | `…0023_provider_verification`, `…0025_review_hardening` | Locked acceptance tests; show rejection reason and resubmit; states expired and suspended | W4-T8 |
| C1.3 Listing and discovery | Partial | `src/provider/ListingScreen.tsx`, `listing.ts` | `provider-listing-database.test.ts` | `…0024_provider_listing`, `…0026_provider_verified_list` | Label mismatch; preview vs publish separation | W4-T8 |
| C2.1 Workspace | Partial | `src/auth`, `src/staff` | `login-academy-isolation-database.test.ts` | `…0015_workspace_foundation`, `…0016` | One own academy per coach, may join others (21 Dec 2026, replaces "one academy per tutor"; see onboarding-v2) | W4-T6 |
| C2.2 Staff roles | Partial | `src/staff/*` | `staff-assistant-*.test.ts` | `…0079`, `…0080`, `…0081` | Assistant role only for attendance; role matrix for other tasks | W4-T5 |
| C2.3 Staff lifecycle | Partial | `src/staff/AssistantsCard.tsx`, `rules.ts` | `staff-assistant-invites-*.test.ts` | `…0018_workspace_staff` | Suspension not built | W4-T5 |
| C3.1 Batches | Partial | `src/classes`, `src/roster` | `roster-lifecycle.test.ts`, `classes.test.ts` | `…0017_workspace_roster` | Founder checks 35 and 36 not run (DEBT-03); archive success path | W2-T9 |
| C3.2 Roster and import | Partial | `src/roster/*`, `src/onboarding/ScanRosterScreen.tsx`, `supabase/functions/scan-roster` | `roster-scan-*.test.ts`, `enrolment-pause-*.test.ts` | candidate `202612020010_enrolment_pause_resume` (not applied) | Apply and verify pause/resume migration | W4-T4 |
| C4.1 Today | Partial | `src/today/*` | `today-tiles.test.ts`, `e2e/coach-v3-topbar-today.spec.ts` | none | Prototype parts missing (see `docs/product/coach-plus/PROTOTYPE_TRACE.md`); attendance tile "Not available" (DEBT-13) | W2-T1 |
| C4.2 Work queues | Partial | `src/today/NeedsYou.tsx`, `wrapUp.ts`, `src/followups/*` | `needs-you*.test.ts`, `end-of-day-queue` e2e | `…0073_followups` | Voice drafts must appear in Needs-you and end-of-day | W1-T7, W2-T2 |
| C4.3 Tiles and reports | Partial | `src/today/TodayTiles.tsx`, `src/reports/*` | `today-tiles.test.ts`, `report-*.test.ts` | none | Wire new tiles (voice drafts waiting, UPI pending) | W2-T2, W3-T3 |
| C5.1 Repeating classes | Partial | `src/classes/repeat.ts`, `RepeatClassesCard.tsx`, `src/holidays/*` | `repeating-classes.test.ts`, `holidays.test.ts` | `…0077_academy_holidays` | Fixed-date holidays only; lunar calendar parked (DEBT-06): decide data-entry holidays | W2-T4 |
| C5.2 Cancel and reschedule | Partial | `src/classes/cancel.ts`, `venue.ts`, `scheduleNotice.ts` | `cancel-reason.test.ts`, `schedule-changes.test.ts` | `…0072_venue_reschedule` | Notices must be in-app/push content-free; history already there | W0-T1, W2-T3 |
| C5.3 Make-up classes | Partial | `src/classes/makeup.ts`, `MakeupCard.tsx` | `makeup-classes.test.ts` | `…0071_makeup_classes` | Offer record only; add schedule and accept flow; WhatsApp offer must go in-app | W2-T5 |
| C6.1 Trial requests | Partial | `src/trials/*` | `trial-requests*.test.ts`, `trial-guards*.test.ts` | `…0035_trial_requests`, `…0003_trial_guards` | Shared Accept/Decline reply field without confirm (DEBT-08) | W4-T1 |
| C6.2 Propose time | Partial | `src/trials/*` | `trial-enrolment*.test.ts` | `…0070_trial_enrolment` | Close with e2e | W4-T1 |
| C6.3 Enrol after trial | Partial | `src/trials/*`, `src/roster/*` | `trial-enrolment*.test.ts` | `…0070` | Accept does not hold a seat (I-7, founder decision); child match by exact phone digits, no lock for concurrent enrols (DEBT-13) | W4-T2, W4-T3 |
| C7.1 Attendance | Built and tested (dev) | `src/classes/service.ts`, `src/today/CoachAttendanceAlerts.tsx` | `attendance-excused.test.ts` | candidates | Regression only | W6-T3 |
| C7.2 Correction history | Built and tested (dev) | `src/classes/AttendanceCorrection.tsx`, `history.ts` | `attendance-history.test.ts`, `e2e/attendance-correction.spec.ts` | candidates | Regression only | W6-T3 |
| C8.1 Post feedback | Partial | `src/observations/*` (`postForm.ts`, `ObservationsScreen.tsx`) | `post-form.test.ts`, `observations*.test.ts` | `…0005_observations`, `…0020_workspace_feedback` | Typed form only; voice entry added in wave 1 | W1-T6, W1-T7 |
| C8.2 Audience and review | Partial | `src/observations/service.ts` (`save_observation`, `queue_parent_feedback`), `WhatsAppReview.tsx` | `reviewed-feedback-database.test.ts` | `…0011_reviewed_feedback_media` | WhatsApp sharing still exists; remove for child content | W0-T1 |
| C8.3 Media | Partial | `src/class-media/*`, `src/photos/*` | `class-media.test.ts`, `photos.test.ts` | `…0008_private_photos` | Hosted enablement unconfirmed; remove WhatsApp share of media | W0-T1, W2-T6 |
| C9.1 Threads | Partial | `src/messages/*` | `parent-messages*.test.ts`, `messages-inbox.test.ts` | `…0074_parent_messages`, `…0002_inbox` | No delivery state (S3.1) | W2-T7 |
| C9.2 Announcements | Partial | `src/today/CoachAnnounce.tsx`, `pushNotify.ts`, `supabase/functions/notify-batch` | `class-announcements*.test.ts` | `…0026_class_announcements`, `…0030_web_push` | Push body must be content-free; native push needs Firebase key (DEBT-05, parked) | W0-T2 |
| C9.3 Follow-ups | Partial | `src/followups/*`, `src/checkins/*` | `followups*.test.ts`, `checkins.test.ts` | `…0073_followups` | WhatsApp reminders naming a child: apply founder decision; retry idempotency (DEBT-07) | W0-T3, W2-T8 |
| C10.1 Fee plans | Partial | `src/fees/plans.ts`, `FeePlanCard.tsx` | `fee-plans.test.ts` | `…0006_fees` | Plan versions | W3-T4 |
| C10.2 Invoices and payments | Partial | `src/fees/*`, `FeeV3.tsx` | `fees*.test.ts`, `fee-disputes-candidate.test.ts` | candidate `…0071_fee_invoice_disputes` (not applied) | Apply dispute migration after review (DEBT-14) | W3-T5 |
| C10.3 Receipts and reminders | Partial | `src/fees/receipt.ts`, `reminder.ts` | `fee-receipts.test.ts`, `fee-reminders.test.ts` | none | Reconciliation of recorded vs expected; reminders move in-app (per founder decision) | W3-T6 |
| C11.1 Reports | Partial | `src/reports/*` | `monthly-report.test.ts`, `reports-export.test.ts` | none | Monthly report WhatsApp-only delivery; in-app delivery | W1-T8, W5-T6 |
| C11.2 Settings, export, closure | Partial | `src/settings/*`, `src/account/*` | `data-requests*.test.ts`, `account-closure-candidate.test.ts` | `…0075_account_closure`, `…0075_account_requests` | Closure records a request only; retention and deletion job (S4.2) | W6-T2 |
| C11.3 Support | Partial | `src/support/*` | `support-cases*.test.ts` | `…0076_support_cases`, `…0001_independent_support_triage` | Operator review screen (DEBT-11) | W6-T5 |

## Coach additions (PRD 6A)
| ID | Status | Code | Gap | Wave and tasks |
|---|---|---|---|---|
| C10.4 UPI payment link | Not touched | `src/fees/*`, candidate `…0001_academy_payment_settings` (new) | Voice plan Task 3 | W3-T1, W3-T2 |
| C12.1 Voice capture per batch | Not touched | new `src/voice/*` | Voice plan Tasks 4 and 7 | W1-T3, W1-T6 |
| C12.2 AI draft split by child | Not touched | `supabase/functions/voice-draft` (new) | Voice plan Task 5 | W1-T4, W1-T5 |
| C12.3 Review and approve | Not touched | new `src/voice/*`, reuse `src/observations/service.ts` | Voice plan Task 7 | W1-T6, W1-T7 |
| C13.1 Skill checklists | Partial | `src/teachingpath/*`, `src/learning/*` | Fixed skill tags only; per-subject checklists | W5-T1 |
| C13.2 Portfolio and reading clips | Partial | `src/photos/*`, `src/class-media/*` | Photos with feedback only; portfolio view and short clips | W5-T2 |
| C13.3 Home practice | Partial | `src/observations/postForm.ts` | Manual try-at-home line; suggestions | W5-T3 |
| C14.1 Workshops and camps | Not touched | new `src/workshops/*` | Date-bound events with their own roster and fee | W5-T4 |
| C14.2 Material kit fees | Not touched | `src/fees/*` | Extra fee line on a workshop or batch | W5-T5 |

## Shared items the Coach app depends on
| ID | Status | Gap | Wave and tasks |
|---|---|---|---|
| S1.1 Identity states | Partial | Account states incomplete (suspended, closing) | W6-T1 |
| S1.2 Authorization matrix | Partial | Role matrix incomplete; RLS tests exist | W4-T5, W6-T1 |
| S2.1 Data model | Partial | Core tables exist; voice tables added in W1-T3 | W1-T3 |
| S2.2 Event contracts | Not touched | No versioned events; define minimal set for pilot metrics | W6-T4 |
| S3.1 Delivery state | Partial | Web push, no queued/sent/failed state | W2-T7 |
| S3.2 Payment gateway | Not touched | Paid gateway shelved; founder decision. UPI link is the interim | Founder gate (W6) |
| S3.3 Media and identity verification | Partial | Private media done; identity verification not planned now | none |
| S4.1 Audit | Partial | Attendance correction history only; add voice approve and fee edits | W6-T2 |
| S4.2 Retention and deletion | Not touched | Closure records only; purge jobs incl. voice (Task 4 `purge_expired_voice_data`) | W1-T3, W6-T2 |
| S5.1 Support | Partial | Operator screen | W6-T5 |
| S5.2 Ops process | Not touched | No process in repo; founder to define | Founder gate (W6) |
| S6.1 Analytics events | Not touched | Minimal events for pilot success measures | W6-T4 |
| S6.2 Outcome measures | Not touched | Needs S6.1 and real usage | After pilot |

## Cross-cutting tasks (not tied to one row)
W0-T4 repo and hosted hygiene; W0-T5 provider memo and gate; W1-T1 parent receive path; W1-T2 recording feasibility; W6-T6 hosted verification and readiness checklist; W6-T7 real-family gate.
Paths marked as new in the wave files (for example `src/voice/*`, `supabase/functions/voice-draft/*`) do not exist yet; the voice plan file lives on PR #161 until merged.
