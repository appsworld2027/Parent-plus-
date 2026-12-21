# Coach Plus launch readiness (P6) — 29 Nov 2026

Base: MM/development 5dd642a (Vercel preview READY, serves "Coach Plus"). Run on branch MM/coach-plus-p6. Skills used: using-superpowers, session-handover, verification-before-completion. Cezar: NOT run. Final re-run after P1–P2, P4, P5 merged (b0fa7c7) done for checks 1–4; the Vercel preview of that commit and the P1/P3 branch (MM/coach-plus-p1p3) merge status are NOT re-checked.

**Verdict: NO-GO for real families. GO for a fictional-data pilot on the Vercel preview.** Checklist 8/13 ticked (evidence only).

## Go / no-go checklist
| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Typecheck + unit + component (`npm run check`) | ✅ | (re-run after P1–P5 merged, b0fa7c7) 1045 passed + 2 expected-fail; component 68 passed |
| 2 | Full browser suite | ✅ | (re-run b0fa7c7) 406 passed, 1 skipped (SU-12 password bypass, skipped by design in the spec), 0 failed, 5.8 min, fixture backend |
| 3 | `export:web` | ✅ | exit 0 (b0fa7c7) |
| 4 | `export:android` | ✅ | exit 0 on b0fa7c7 (bundle export only; not a device run) |
| 5 | SC-04 safety note refusal + parent isolation DB tests (disposable PGlite) | ✅ | safety-notes-candidate SN-03/SN-04/SN-05 pass; 10 DB files, 143 passed + 2 expected-fail (parent, identity, reviewed feedback, reactions, quick signals, academy isolation, workspace authz, classes, announcements) |
| 6 | Independent security review (fresh agent, static read) | ⚠️ done, findings open | see below; 0 Critical, 1 High, 3 Medium |
| 7 | Vercel preview opens | ✅ | deployment for 5dd642a READY, HTTP 200, title "Coach Plus" |
| 8 | Founder-script rows match UI | ⚠️ partial | rows are exercised by the passing browser suite (fixture backend); NOT clicked through manually on the preview |
| 9 | Security High/Medium fixed | ✅ in candidate SQL + tests (not applied) | H1 in `202611270022_verified_email_gate.sql`; M1/M2/M3 + L1/L2/L8 in new `202611290050_security_hardening.sql`; `tests/security-hardening-candidate.test.ts` (12) and `login-verified-email-candidate` AI-09b; mutation check: weakening the host rule, link check or rate limit makes the tests fail; `npm run check` 826 passed. Hosted apply + notify-batch redeploy NOT done |
| 10 | Real login / hosted parentplus-dev check | ❌ NOT RUN | |
| 11 | Real device, native push, screen reader | ❌ NOT RUN | |
| 12 | Independent review of SQL candidates incl. P1–P5 | ⚠️ static read of 034/035/040 + fixes done; B1/B2 app fixes and client code NOT reviewed | second review above |
| 13 | Founder gates below | ❌ | founder only |

## Security findings (static review; fixes added as candidates, nothing applied or deployed)
Status: H1, M1, M2, M3 fixed in candidate SQL and `supabase/functions/notify-batch/index.ts` (host allow-list, rate-limit claim, 10 s timeout). Order when applying to parentplus-dev (needs explicit apply step, validated on disposable DB first): 202611270022 (verified email gate; also re-test the app with an unconfirmed account), then 202611290050, then redeploy notify-batch (it calls `claim_push_broadcast`, so deploying it first would block pushes). Fixed-by-the-same-file lows: L1, L2, L8. Still open: L3–L7 and an independent re-review of the fixes (NOT RUN).
Original findings:
- **H1** `supabase/candidates/202611270022_verified_email_gate.sql:12-14`: the verified-email restriction sits only on `academies`; other tables go through SECURITY DEFINER `coach_private.owns_academy()`, which bypasses it. An unverified account that owns an academy could still read/write students, attendance, fees, safety notes. Fix: check `caller_email_verified()` inside `owns_academy()`; re-test on another table. Candidate is NOT applied, so no live exposure.
- **M1** parent signals, announcements and push targets (`migrations/202611270023`, `candidates/…026`, `…280030`) check only `active` link + enrolment; they ignore enrolment start/end, archived students/batches and verified-email change, unlike the attendance read. Fix: one shared eligibility helper.
- **M2** push endpoint allow-list accepts any `*.googleapis.com` (`candidates/202611280030:31`, `notify-batch/index.ts:14`). Restrict to named push hosts; validate keys.
- **M3** no rate limit/audit on `notify-batch` or `post_batch_announcement`.
- Low: L1 subscription hijack/cap, L2 signal after class end/no cooldown, L3 reactions after withdrawal, L4 provider doc mime/size trust, L5 admin retention of provider documents, L6 `provider_admins` no RLS, L7 optional `p_submitted_at`, L8 duplicate rows on double enrolment.
- Not reviewed: migrations 001–014, candidates 015–021, parent attendance candidates, storage/auth settings, Edge Function deploy config, live dev DB, runtime behaviour.

## Founder-only gates (not build work)
1. `/approve` to release MM/development to `main`.
2. Privacy and legal review, plus a human-commissioned independent security review, before ANY real family or child data.
3. Hosted production database and settings decisions (this repo touches only parentplus-dev).
4. Optional: AI provider key and cost; Firebase key for native push; trademark check for "Coach Plus".

## Still to do for P6 (next pass)
Re-run items 1–5 after P1–P5 merge; fix H1/M1/M2 with tests once the owning sessions finish; hand-check founder rows 1–32 on the preview.

## Test-pack coverage audit (29 Nov, `python3 docs/archive/scripts/audit-coach-plus-coverage.py`)
Run after `python3 scripts/build-test-pack.py` and `python3 scripts/scenario-workbook.py` (testing/test-pack/* and every workbook rebuilt). PASS counts only rows already recorded PASS with evidence; nothing was upgraded. "Gaps" lists the 13 categories of `docs/quality/test-plans/README.md` with no scenario (heuristic match on test type); the README allows excluding irrelevant categories **with a stated reason**, which is not yet written for these features. `child-card` is the built slice of planned `coach-plus-child-card` (alias, no separate test pack). Features still to land from P1–P5 are NOT in this table; re-run the audit when they merge.

| Feature | Scenarios | PASS | NOT RUN | BLOCKED | Other | Gaps |
|---|---|---|---|---|---|---|
| attendance-patterns | 38 | 14 | 24 | 0 | 0 | missing categories: negative, boundary, concurrency |
| child-card | 10 | 9 | 1 | 0 | 0 | complete |
| child-progress-timeline | 29 | 10 | 19 | 0 | 0 | missing categories: negative, boundary, integration, data integrity, concurrency |
| class-announcements | 45 | 12 | 33 | 0 | 0 | complete |
| class-reminders | 34 | 6 | 28 | 0 | 0 | missing categories: negative, boundary |
| coach-needs-you | 35 | 13 | 22 | 0 | 0 | missing categories: negative, boundary, concurrency |
| coach-plus-child-card | 26 | 0 | 26 | 0 | 0 | missing categories: integration, data integrity, concurrency |
| coach-plus-class-share | 32 | 9 | 23 | 0 | 0 | complete |
| coach-plus-coach-page | 51 | 14 | 37 | 0 | 0 | complete |
| coach-plus-trial-waitlist | 36 | 0 | 36 | 0 | 0 | complete |
| coach-plus-week-fees-unwell | 56 | 17 | 39 | 0 | 0 | complete |
| coach-spotlight | 56 | 30 | 26 | 0 | 0 | complete |
| core-academy-onboarding | 32 | 0 | 32 | 0 | 0 | complete |
| core-class-media | 35 | 0 | 35 | 0 | 0 | complete |
| core-classes-attendance | 41 | 0 | 41 | 0 | 0 | complete |
| core-feedback-observations | 34 | 0 | 34 | 0 | 0 | complete |
| core-fees | 45 | 0 | 45 | 0 | 0 | complete |
| core-parent-identity | 35 | 0 | 35 | 0 | 0 | complete |
| core-parent-workspace | 32 | 0 | 32 | 0 | 0 | complete |
| core-profile-photos | 27 | 0 | 27 | 0 | 0 | complete |
| core-roster-scan | 40 | 0 | 40 | 0 | 0 | complete |
| core-roster | 53 | 0 | 53 | 0 | 0 | complete |
| core-shell-diagnostics | 17 | 0 | 17 | 0 | 0 | missing categories: negative, boundary, integration, data integrity, concurrency |
| core-whatsapp-share | 29 | 0 | 29 | 0 | 0 | missing categories: integration, data integrity, concurrency |
| end-of-day-queue | 28 | 7 | 21 | 0 | 0 | missing categories: negative, boundary, concurrency |
| fee-receipts | 35 | 11 | 24 | 0 | 0 | missing categories: negative, boundary, concurrency |
| fee-reminders | 34 | 7 | 27 | 0 | 0 | missing categories: concurrency |
| holiday-calendar | 24 | 2 | 22 | 0 | 0 | missing categories: integration, data integrity, concurrency |
| login-academy-isolation | 39 | 0 | 39 | 0 | 0 | complete |
| login-recovery | 42 | 0 | 42 | 0 | 0 | complete |
| login-session-stability | 31 | 0 | 31 | 0 | 0 | missing categories: negative, boundary, integration, data integrity, concurrency |
| login-signin-verification | 43 | 0 | 43 | 0 | 0 | complete |
| login-signout-change-password | 38 | 0 | 38 | 0 | 0 | complete |
| login-signup-password-rules | 44 | 0 | 44 | 0 | 0 | complete |
| monthly-progress-report | 32 | 4 | 28 | 0 | 0 | missing categories: concurrency |
| needs-you-fees-overdue | 72 | 44 | 28 | 0 | 0 | complete |
| parent-attendance | 31 | 8 | 23 | 0 | 0 | missing categories: negative, boundary, concurrency |
| parent-notification-badge | 26 | 6 | 20 | 0 | 0 | missing categories: negative, boundary, integration, data integrity, concurrency |
| parent-quick-signals | 41 | 13 | 28 | 0 | 0 | missing categories: negative, boundary |
| parent-reactions | 38 | 12 | 26 | 0 | 0 | missing categories: negative, boundary |
| provider-listing-publish | 60 | 0 | 60 | 0 | 0 | complete |
| provider-profile-verification | 51 | 0 | 51 | 0 | 0 | complete |
| quick-start-safety-card | 59 | 18 | 41 | 0 | 0 | complete |
| safety-notes | 41 | 10 | 31 | 0 | 0 | complete |
| schedule-changes | 48 | 18 | 30 | 0 | 0 | missing categories: negative, boundary |
| signal-attendance | 37 | 10 | 27 | 0 | 0 | missing categories: negative, boundary |
| smart-attendance-defaults | 25 | 3 | 22 | 0 | 0 | missing categories: negative, boundary, concurrency |
| teaching-path | 80 | 43 | 37 | 0 | 0 | complete |
| web-push | 37 | 8 | 29 | 0 | 0 | missing categories: negative, boundary |
| **Total (49 features)** | 1904 | 358 | 1546 | 0 | 0 | 21 feature(s) with gaps |

Build-script fixes made for this audit: `build-test-pack.py` no longer aborts on `child-card`, keeps already-recorded rows (PASS count before = after for every feature) and no longer drops hand-written rows that sit after its generated block. Before this fix, running it deleted recorded PASS rows of class-share, coach-page, week-fees-unwell and teaching-path.

## Second independent review (fresh agent, 29 Nov, static read, after P1–P5 merged)
- Part A (re-review of the fixes): no Critical/High; fixes hold. Lows fixed: IST dates for announcements and push targets. Open, documented: **A-M1** the verified-email gate would lock out any account with no `email_confirmed_at` (phone-OTP/anonymous); none exist in `src` today, confirm hosted auth providers before applying. **A-M2** per-row `auth.users` lookup in every policy (performance only; measure before the gate is applied). Lows open: shared-device push owner, subscribe cap race, `broadcast_log` retention, VAPID key creation before batch check.
- Part B (new candidates 034 p5, 034 teaching_path, 035 trial_requests, 040 coach_page): **B-M1 fixed** (`get_parent_teaching_paths` now uses the shared parent rule) and **B-M2 fixed** (contact screening on all five coach-page fields, non-ASCII digits, `.`/`/` separators, link words) in `202611290050_security_hardening.sql` with tests (14 pass; reverting either fix fails a test). Lows open: trial requests have no delete/erase and no per-coach limit or phone format check; coach-page token is a plaintext bearer without expiry; `restore_student` revives the old guardian link without new approval; `cancel_class` allows a class with marks; `correct_class_attendance` skips enrolment/archive recheck. Not reviewed: hosted grants, client code, provider candidates 023–025, parent-link lifecycle triggers, storage, Edge Function deploy settings.
- Apply order if authorised: 202611270022, 034 teaching_path, 040 coach_page, 202611290050, then redeploy notify-batch.

## Update 29 Nov (review session, checkpoint 2026-11-29-coach-plus-review-session.md)
Fresh install + `npm run check`: 1109 unit + 72 component pass (was 1065 + 70). Independent reviews of P1, P2, P3, P4 run by fresh agents that executed the tests; fixes made test-first for P2 name guard, P4 contact screening (app + hosted `page_text_ok`, additive, recorded), unwell retry list, P3 diagnosis/comparison wording and double-tap. Re-review of these fixes: PENDING. OPEN: trial list 200-row cut-off, unwell retry idempotency, name-heuristic limits. Coverage audit: 0 features with gaps (rows are NOT RUN templates, to be refined). Verdict unchanged: NO-GO for real families; GO for fictional-data pilot. Full browser suite, export builds and the preview click-through were NOT re-run after these fixes. Cezar not run.
