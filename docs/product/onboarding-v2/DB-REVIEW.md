# Onboarding v2 database candidate: independent security review (C6, C9)

Reviewer: a session that did not write the candidate. Date 21 Dec 2026. Base: `claude/fb19-integration` at 11cf33a83.
Reviewed: `supabase/candidates/202612211000_onboarding_v2.sql` (untouched) and `tests/onboarding-v2-db.test.ts`.
Evidence: PGlite run `npx vitest run tests/onboarding-v2-db.test.ts` = 27 passed. Real Postgres, real PostgREST and real concurrency: **NOT RUN**.

## Verdict: APPLY-AFTER-FIXES
No data-exposure or privilege defect was found in the original. Three small hardening defects (F1 to F3) and one test gap (T1) are fixed in a follow-up candidate, `supabase/candidates/202612211001_onboarding_v2_review_fixes.sql`, with tests in `tests/onboarding-v2-db-review.test.ts` on branch `onb/db-review-fix` (shown failing on the original with `APPLY_FIX=0`, passing with the fix; 32/32 with the original suite). Apply both files in order on `parentplus-dev`. The original file stays untouched.

## Mutation checks (edited copies of the SQL in a temp dir; each run against the unchanged test file)
| Mutation | Result |
|---|---|
| remove `a.discoverable` filter | killed (discovery-off test) |
| remove 3-character minimum | killed |
| remove `a.owner_id <> auth.uid()` in lookup | **SURVIVED** (T1) |
| remove rate limit (`used >= 100000`) | killed |
| replace plain match with `ilike '%'||q||'%'` | killed (wildcard test) |
| remove `fb16_require()` from lookup | killed |
| remove owner check in invite_preview | killed |
| remove invited-email check in invite_preview | killed |
| ignore `revoked_at` in invite_preview | killed |
| drop `done is final` clause | killed |
| revoke from public only (anon left) | killed (static test) |
| archived classes counted in coach_home_ready | killed |
| remove advisory lock | **SURVIVED** (expected: PGlite is one connection; concurrency NOT RUN, see item 6) |

## Items
| # | Item | Result | Notes |
|---|---|---|---|
| 1 | Functions: definer vs invoker, search_path, qualified names, grants | PASS with F1 | All six pin `search_path = ''` and schema-qualify (including `pg_catalog.*`). Grants: revoke from public and anon, execute to authenticated only; static test enforces. `coach_onboarding_get` (INVOKER, own-row RLS) and `academy_set_discovery` (INVOKER, `own_academy` policy plus CHECK) are correctly invoker. `academy_lookup`, `invite_preview`, `coach_home_ready` must be DEFINER (academies, invites, staff are owner-only) and each starts with `fb16_require()` (verified, non-anonymous). F1: `coach_onboarding_set` is INVOKER but the table grants insert and update to authenticated, so the "done is final" rule is bypassable by a direct table write (own row only; no cross-user effect). Fix: revoke insert, update; make the setter DEFINER. |
| 2 | RLS on every new table and column | PASS | `coach_onboarding`: RLS on, one policy (`fb16_caller_ok() and user_id = auth.uid()`), no anon. `academy_lookup_attempts`: RLS on, no policy, no grant (test shows permission denied). New columns `discoverable`, `area` sit on `academies`, whose `own_academy` plus restrictive `verified_email_only` policies apply; a coach cannot read another academy row (test). Residual: an owner can name their academy anything and make it discoverable (impersonation of another academy name in lookup). Lookup carries no id, so linking needs an invite; record as product risk, not a DB defect. |
| 3 | Lookup: name+area only, wildcards, enumeration, rate limit | PASS with F2, F3, T1 | Returns only `name, area` of discoverable academies with an area, never the caller's. Matching uses `strpos(lower(..))`, so `%` and `_` are literal (mutation to ILIKE is caught). Error text is the same for any query; no data-dependent error path. Rate limit is keyed on `auth.uid()` under a per-user advisory lock, so many sessions of one user share one budget and cannot starve another user; P0409 rolls back before the insert, so refused calls cost nothing. Residual: many accounts can enumerate names (3-char queries, 10 rows each); accepted because name and area are public by the owner's choice; the sign-up-easy directive (DEBT-21) makes this a launch item. F2: the 1-day purge ran on every call as an unindexed full scan (index is on `(user_id, at)`), inside the caller's lock; fixed with an index on `at` and a 100-row `skip locked` batch. F3: "3 characters after trimming" counts inner spaces, so `l c` passes and matches most names; also no upper bound on query length. Fixed: 3 non-space characters, max 60. T1: the owner exclusion is untested (mutation survives); new test added. Note: PostgREST honors `Prefer: tx=rollback` only if `db-tx-end` allows override (default commit); NOT RUN against hosted config, confirm it is not enabled. |
| 4 | invite_preview | PASS | Hash lookup on unique-indexed `token_hash`; unknown, revoked, wrong-email and owner's own invite all return the same `{status:'wrong'}`; academy name and area only when `valid`; expired and used carry nothing. Does not reveal whether an email exists (a mismatch is indistinguishable from an unknown token). Valid path does two extra subselects, but with 128-bit tokens a timing oracle is not exploitable. No rate limit: acceptable for 128-bit tokens; a bearer invite that was used or declined reads `used` to any verified holder of the token, which is fine (they hold the token). |
| 5 | Additive, idempotent, error codes | PASS | `create ... if not exists`, `add column if not exists`, constraint guarded by pg_constraint check, `drop policy if exists`, `create or replace`; the test applies the file twice. Adding the CHECK on existing rows passes (discoverable false, area null) and takes a brief lock. No `40001` (static test); retryable limit uses `P0409`. No destructive statement. Existing rows need no backfill. |
| 6 | Advisory lock under concurrency | PASS by reasoning, NOT RUN | `pg_advisory_xact_lock(hashtextextended(uid::text, 211000))` serialises one user's lookups and is released at commit or abort, so the count-then-insert cannot be raced to exceed 10. Distinct seed (211000) vs `create_coach_invite` (161020) makes cross-feature key collision negligible. Waiters of the same user queue for the length of one fast call; they do not block other users. Over-limit callers still take the lock, so one user firing a burst briefly holds that many pool connections; low risk, optional `set local lock_timeout` could be added. The old unbounded purge (F2) was the only cross-user contention source. Real Postgres concurrency test: NOT RUN. |
| 7 | Existing flows | PASS | `accept_coach_invite`, `preview_coach_invite`, `ensure_my_space` untouched; test F1 confirms accept still links and the coach keeps their own academy. Existing academies get `discoverable=false, area=null`. `ensure_my_space` returns the owner's own row (now with two more columns, harmless). The new function names do not clash with existing ones. |

## Findings and exact fixes (all in 202612211001_onboarding_v2_review_fixes.sql)
- F1 (low, integrity): `revoke insert, update on public.coach_onboarding from authenticated;` and recreate `coach_onboarding_set` as `security definer` (body unchanged).
- F2 (low, performance and contention): `create index ... on public.academy_lookup_attempts(at)`; purge `delete ... where id in (select id ... where at < now() - interval '1 day' limit 100 for update skip locked)`.
- F3 (low, abuse): minimum of 3 non-space characters; return empty (no allowance used) when the trimmed query exceeds 60 characters.
- T1 (test gap): owner never sees own academy in lookup (kills the surviving mutation).

## Not run / open
Real Postgres concurrency of the lock; hosted PostgREST settings (`db-tx-end`); the `parentplus-dev` migration list (candidate not applied anywhere); multi-account enumeration (accepted residual). Apply order, checkpoint and DATABASE_CHANGES row remain the orchestrator's (C2).
