# Coach Plus launch readiness (P6) — 29 Nov 2026

Base: MM/development 5dd642a (Vercel preview READY, serves "Coach Plus"). Run on branch MM/coach-plus-p6. Skills used: using-superpowers, session-handover, verification-before-completion. Cezar: NOT run. Re-run at the end of P1–P5 merges is still PENDING (this is the first pass).

**Verdict: NO-GO for real families. GO for a fictional-data pilot on the Vercel preview.** Checklist 8/13 ticked (evidence only).

## Go / no-go checklist
| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Typecheck + unit + component (`npm run check`) | ✅ | 77 files, 796 passed + 2 expected-fail; component 27 passed |
| 2 | Full browser suite | ✅ | 348 passed, 1 skipped (SU-12 password bypass, skipped by design in the spec), 0 failed, 6.4 min, fixture backend |
| 3 | `export:web` | ✅ | exit 0 |
| 4 | `export:android` | ✅ | exit 0 (bundle export only; not a device run) |
| 5 | SC-04 safety note refusal + parent isolation DB tests (disposable PGlite) | ✅ | safety-notes-candidate SN-03/SN-04/SN-05 pass; 10 DB files, 143 passed + 2 expected-fail (parent, identity, reviewed feedback, reactions, quick signals, academy isolation, workspace authz, classes, announcements) |
| 6 | Independent security review (fresh agent, static read) | ⚠️ done, findings open | see below; 0 Critical, 1 High, 3 Medium |
| 7 | Vercel preview opens | ✅ | deployment for 5dd642a READY, HTTP 200, title "Coach Plus" |
| 8 | Founder-script rows match UI | ⚠️ partial | rows are exercised by the passing browser suite (fixture backend); NOT clicked through manually on the preview |
| 9 | Security High/Medium fixed | ✅ in candidate SQL + tests (not applied) | H1 in `202611270022_verified_email_gate.sql`; M1/M2/M3 + L1/L2/L8 in new `202611290040_security_hardening.sql`; `tests/security-hardening-candidate.test.ts` (12) and `login-verified-email-candidate` AI-09b; mutation check: weakening the host rule, link check or rate limit makes the tests fail; `npm run check` 826 passed. Hosted apply + notify-batch redeploy NOT done |
| 10 | Real login / hosted parentplus-dev check | ❌ NOT RUN | |
| 11 | Real device, native push, screen reader | ❌ NOT RUN | |
| 12 | Independent review of B1/B2 fixes, P1–P5 slices | ❌ NOT RUN | |
| 13 | Founder gates below | ❌ | founder only |

## Security findings (static review; fixes added as candidates, nothing applied or deployed)
Status: H1, M1, M2, M3 fixed in candidate SQL and `supabase/functions/notify-batch/index.ts` (host allow-list, rate-limit claim, 10 s timeout). Order when applying to parentplus-dev (needs explicit apply step, validated on disposable DB first): 202611270022 (verified email gate; also re-test the app with an unconfirmed account), then 202611290040, then redeploy notify-batch (it calls `claim_push_broadcast`, so deploying it first would block pushes). Fixed-by-the-same-file lows: L1, L2, L8. Still open: L3–L7 and an independent re-review of the fixes (NOT RUN).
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
