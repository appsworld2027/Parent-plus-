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

## Update: independent review and fixes (29 Nov)
Independent review (fresh agent "Quinn", commit c98012f): PASS WITH FINDINGS. Ran npm run check (all pass), Playwright 28/28, 8 mutation checks all killed; found no privacy leak in the SQL or public route. Findings and disposition:
1. Address/phone/email only checked in Area; short names; roster changes after publish -> FIXED: free fields refuse phone, email, street address (app + database); names of 2+ letters; a shared page is re-checked against the roster when the screen opens and warns. Database child-name check still NOT built (app rule only).
2. Area filter missed apartments, society, avenue, villa, tower, plurals -> FIXED (app + database).
3. Unwell: partial cancel left families untold; Review wiped the retry list; stale preview -> FIXED, with browser tests (retry list kept, stale preview cleared, class-save failure tells nobody and says so) and a unit test for partial notices. The midway-failure case itself is NOT run in a browser (fixture has one class).
4. My Week stale after unwell -> FIXED (reloads after cancel; browser-tested).
5. My Week 500-row cut -> now shows "could not load" instead of a silent cut (code only; NOT run with 500+ classes).
6. Coach page message colour and announcement -> FIXED (explicit ok flag, alert role, polite live region; screen reader NOT run).
7. Per-class with 0 classes -> now refused. Term plan with sibling discount rounds each month separately (documented, kept).
8. No noindex/no-referrer on the public page -> NOT done (low; unguessable link).
9. CP-12 double-tap overstatement -> split: CP-12 PASS (failed save only), CP-12b NOT RUN.
HOSTED: second additive migration `coach_page_hardening` applied to parentplus-dev (replaces the area check, adds coach_pages_no_contact); table empty; candidate SQL file updated to match; validated on the disposable database first.
Review of the fixes themselves: not re-reviewed independently (pending).
Test pack: both features registered with sub-feature, role and failure scenarios and 50 data records each (scripts/build-test-pack.py). The generator currently stops on `child-card` (another session's slug is missing from its catalogue); the two P4 slugs were generated before that check.

## Update: second independent review (29 Nov) and fixes
Re-review of the fixes (fresh agent, origin/MM/development e28e186): PASS WITH FINDINGS; npm run check pass (95 files / 1043 unit, 68 component), Playwright 31/31; 6 of 8 mutations caught. Findings and disposition:
1. Phone numbers bypassed the contact rule (slash, dot, brackets, Devanagari digits) -> FIXED in app (src/coachpage/page.ts looksLikeContact: 10+ linked digits, a 7+ digit run, +country code; digits of any script) and in the database (coach_private.page_text_ok). Spelled-out numbers are NOT detected (known limit, CP-04d NOT RUN).
2. Price ranges ("1500-2000") wrongly blocked -> FIXED (8 digits allowed); tested in app and database.
3. App/database differences (age_group, street names, Unicode digits in Area) -> FIXED: the database now checks age_group and street-name patterns and Unicode digits in Area.
4. Partial-cancel path untested -> browser test UN-10 added (two classes, second save fails). One batch only, so multi-batch notice selection is covered by the unit test only.
5. Retry list could be dropped by a later successful cancel -> FIXED in code (merged); NOT browser-tested (UN-11 NOT RUN). Edited date/note now also clears the old message.
6. Roster re-check could overwrite the "shared" message -> FIXED: it runs once when the screen opens. NOT tested (CP-05b NOT RUN).
HOSTED: third additive migration `coach_page_contact_screening` applied to parentplus-dev (function coach_private.page_text_ok; replaces the two constraints; table empty). Validated on the disposable database first.
Third review of these latest fixes: NOT done.
