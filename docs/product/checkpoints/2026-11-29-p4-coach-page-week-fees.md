# Checkpoint: P4 coach page + fee plans / unwell / My Week (29 Nov 2026)
Product: Coach Plus. Branch: MM/coach-plus-p4 (merged into MM/development). Status: Saved locally, Synced to GitHub after push (see git log). Verified: no (no fresh session has read it back).
Skills used: using-superpowers, anuman-operating-system, session-handover, writing-plans (contracts in ACCEPTANCE.md), test-driven-development (rules tests shown failing first; DB, e2e and mutation checks), verification-before-completion. Cezar: not run.

## Objective
Build item 6 (coach-shared page) and item 8 (fee plans, coach-unwell notice, My Week) from docs/product/coach-plus/START_HERE.md, contracts first, AI-drafted under founder direction (not separately approved).

## Decisions (also in DECISIONS_LOG.md)
Separate table `coach_pages`, unlisted random-token link, off by default, area only, no children, needs Verified profile; C1.3 listing stays private. Fee plans = calculator only (no tables). Unwell reuses existing cancel + notice path. My Week changes 2.1-F1 (logged); live source = the one owned academy; multi-academy needs candidates 015-018 activated (founder-gated). Candidates 015-021 reviewed, none applied or edited.

## Done, with evidence (local, commit 3388264+)
- Rules + tests: tests/coach-page.test.ts, fee-plans, unwell-notice, my-week (mutation-checked: 2 surviving mutants found, tests added, now killed).
- Disposable DB: tests/coach-page-database.test.ts (13 pass; 5 SQL mutants killed).
- Component: tests/component/Plus4Cards.test.tsx (15).
- Browser (fixture backend, Chromium 1243): e2e/coach-page.spec.ts 8/8, e2e/week-fees-unwell.spec.ts 6/6; locked C1.3 spec + teaching-path + provider-revoke 20/20 after the change.
- npm run check: 82 files, 873 unit pass + 2 expected fail; component 42 pass.
- Browser found a real issue: a roster child's name tokens block any field containing that word (fail-closed by design; message names the rule).

## HOSTED CHANGE (recorded)
parentplus-dev (zcgcnycnanqkbdlwojln), 29 Nov: migration `coach_page` applied = supabase/candidates/202611290040_coach_page.sql (additive: table coach_pages with RLS, trigger on provider_profiles, 5 functions). Pre-check: dependencies present, coach_pages absent, provider_profiles had 0 rows (no real data). Post-check: RLS on; anon has no table privilege; anon may execute only get_shared_coach_page; authenticated may execute the 4 owner functions. Rollback (if ever needed, additive so safe): drop trigger unshare_page_on_unverify; drop functions; drop table coach_pages.

## NOT RUN / NOT DONE
Independent review: see report section below (pending until recorded). Hosted behaviour test (real save/publish/public read); real device/phone; screen reader; export:android; full browser suite; Vercel preview check; DB-level child-name check (app rule only); C1.3 Listing label "Sport" -> "Activity" NOT changed (locked acceptance test names "Sport"; needs a contract-branch change); fee plan storage/versions/automatic invoices NOT BUILT; per-class count is typed, not read from the schedule; multi-academy My Week NOT BUILT live; real parent device receipt of unwell notice; double-tap/offline browser tests for the coach page.

## Next
Independent review result -> fix findings; push; founder tests rows 80-81 on the Vercel preview once deployed.
