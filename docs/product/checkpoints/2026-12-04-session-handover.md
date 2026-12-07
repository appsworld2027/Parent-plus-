> **Superseded as a state record (5 Dec 2026):** wave 0 is merged and wave 1 is paused; the live state is `docs/product/SESSION_STATE.md`. This file stays for the home-tutor decisions it records.

# Session handover: home tutor scope, Coach end-to-end build

Product: Parent Plus / Coach Plus. Stage: planning complete, build not started. Responsible agent: Maya (AI PM) then build agents. Repo `appsworld2027/Parent-plus-`, integration branch `MM/development`, `main` untouched. Date 4 December 2026. Checkpoint status: Saved locally and pushed with this branch; not yet Verified by a fresh session.

## 1. Objective
Make Parent Plus a secure place where home tutors (phonics, art, craft, in societies) and parents share. Tutor feedback effort must be near zero: speak a voice note, AI splits it by child, tutor approves, each parent sees their own child's update inside Parent Plus. Child reports must not go to WhatsApp. Build the whole Coach side end to end first (founder: "No slicing"), then the Parent side. Founder wants speed and go-to-market; timelines are indicative only. Reuse what exists; no clean slate, no heavy rework.

## 2. Approved decisions (founder)
- Voice pipeline Approach A: audio, transcript, split by child. Swappable transcriber adapter. Free provider now, Paid built but disabled (needs founder approval of provider and cap before enabling).
- Splitter is rule-based, uses transcript text only; no second AI provider initially.
- Additive tables `voice_notes`, `voice_drafts`, `voice_draft_items`, private bucket `voice-notes`. Approval reuses `save_observation` then `queue_parent_feedback`.
- Audio deleted on approve or discard, and at most 24 hours; unapproved transcripts and drafts 7 days; recording max 180 seconds.
- UPI: plain `upi://pay` link, tutor confirms payment. One academy per tutor. Fee reminders on WhatsApp untouched for now.
- Privacy conditions (not legal advice): parent consent through invite, provider must not keep or train on audio, collect little, fictional data only until launch approval and lawyer review, fallback if no free provider qualifies. Sharing children's names with the provider is acceptable only under these conditions.
- Design doc APPROVED. Plan docs merged or in PR as listed below.
- Scope: full Coach side (40 sub-features), no tiers or slicing. Founder rejected the 53/19/6/9 tiered 3-week plan ("will not work, move fast and GTM").

## 3. Completed work (evidence)
- PRD updated: addendum and section 6A (13 new sub-features); PR #148, #157 merged. Totals: 74 existing + 13 new = 87.
- Feature list `docs/product/home-tutor/FEATURES.md` (25 features). Status map `docs/product/PRD_STATUS_MAP.md`: Parent 30 = 3 built / 22 partial / 5 not touched; Coach 31 = 2 / 29 / 0; Shared 13 = 0 / 7 / 6; new 13 = 0 / 5 / 8; production-ready 0. Built and tested rows: P1.3, P6.2, P8.2, C7.1, C7.2.
- Design spec merged via PR #160 (merge 89b50f5). Its header on `MM/development` still says DRAFT; the corrected header is in PR #161.
- Voice implementation plan (Tasks 1 to 8) in PR #161 (draft, head 7ee4e1d, checks completed).
- This final plan `docs/product/BUILD_PLAN.md` (replaces `BUILD_PLAN_3_WEEKS.md`) on branch `docs/full-build-plan-20261204`, PR #163 (draft).
- Integration specialist (Ravi) finding: new Coach features are additive except phone OTP, which is possibly fundamental (auth is email-based; SMS paid). Not in scope now.

## 4. Current implementation state
No product code written. No hosted changes. Hosted database state not queried. Reusable code: `save_observation`, `queue_parent_feedback`, `supabase/functions/scan-roster/handler.ts` (pattern for bearer check, owner check, byte cap, timeout, monthly limit RPC, no content logging), class-media bucket and signed upload, `notify-batch` (currently sends batch name and coach free text), `fee_payments.method` includes `upi`, PGlite DB tests (`tests/support/supabaseDatabase.ts`), component tests under `tests/component`.
Voice plan tasks: 1 child content out of WhatsApp (`src/privacy/childContentChannels.ts`, gate `ObservationsScreen.tsx:289`, `MonthlyReportCard.tsx`, `ClassCloseKit.tsx`); 2 content-free push (`notify-batch/payload.ts`); 3 UPI link (`src/fees/upiLink.ts`, candidate migration `202612040001_academy_payment_settings.sql`); 4 voice tables, RPCs and bucket (`202612040010_voice_notes.sql`); 5 Edge Function `voice-draft`; 6 provider memo and founder gate; 7 tutor flow (Recorder, create/upload, request draft, approve, discard; needs `expo-audio`); 8 outline of skills, home practice, portfolio, parent monthly report.

## 5. Quality evidence
Documents reviewed by independent reviewers; corrections applied (monthly report Partial not Built; C1.1, C3.1, C3.2 Partial). Tests: none run for new work (nothing built). Hosted checks never run. NOT RUN: all acceptance and e2e for new features.

## 6. Constraints and known traps
- Release to `main` needs founder `/approve`. No new paid service. No force-push, no deleting branches or closing PRs without founder authorisation. Zero Unmerged Branch Policy: record parent, purpose, starting SHA, destination per branch; reconcile each as MERGED / ALREADY INTEGRATED / BLOCKED before reporting complete.
- Do not ask the founder to run commands or install anything; use secure route for keys.
- Locked `e2e/acceptance/**` tests need written founder authorisation to change.
- Package installs may be blocked in cloud sessions (`expo-audio`).
- Dev Supabase project `parentplus-dev` (ref zcgcnycnanqkbdlwojln), fictional data only. Vercel project `parent-plus-varcel`, previews disabled. AI org repo `appsworld2027/parent-plus-ai-org`.
- WhatsApp removal for child content depends on the Parent in-app view existing first.
- Provider quotas, price and Hindi quality unverified; `pg_cron` availability unknown.

## 7. Open decisions
Update 4 Dec 2026 14:19 IST: the founder parked the three decisions below as debt (DEBT-17 provider and key, DEBT-18 WhatsApp confirmation with default applied, DEBT-19 lawyer-reviewed consent) to solve once the app is fully ready. They do not block the build. Remaining list, for reference:
Founder: free transcription provider and key; whether other WhatsApp messages naming a child stay; Vercel previews; seat hold on trial accept (I-7); sign-in and pricing conflicts (I-10); lawyer review before real families. The founder has directed "build full Coach end to end", which counts as scope approval for `BUILD_PLAN.md`.

## 8. Resource consumption
Measured figures not available; none recorded. Session grew long and was compacted once. Execution mode: native (single session, then fresh reviewer per wave).

## 9. Next action
Open a code session. Read this file, then `docs/product/coach-build/README.md` (task protocol and facts), then only the wave file you are in; `docs/product/BUILD_PLAN.md` is the overview. Merge PR #161 and PR #163 into `MM/development` after checks, then start Wave 0: branch from `MM/development`, register the branch, write a wave checkpoint, implement voice plan Task 1 test-first.

## 10. Memory updates
Founder prefers speed and go-to-market over staged scope; plans must reuse built code; Coach side first, Parent after.

## Ready-to-paste prompt for the next session
"Use my anuman-operating-system skill. Repo appsworld2027/Parent-plus-. Read docs/product/checkpoints/2026-12-04-session-handover.md, then docs/product/coach-build/README.md and wave-0-foundations.md (load other wave files only when you reach them), verify against the repo, then build the full Coach side end to end in the wave order in the plan, starting with Wave 0 (voice plan Task 1). Work natively, test first, merge each branch into MM/development by PR with tests before and after, write a checkpoint per wave, never touch main, ask me only for decisions listed in section 7."
