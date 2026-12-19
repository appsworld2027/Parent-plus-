# Q22 Lane D1 run log (6 Dec 2026)

- Session `Claude QA | Q22 | Cross-cutting`, helper of Q18; reports to Q18 only.
- Branch `qa/q18-lane-d`; immediate parent `ccr-864109a0-wy4gpp` (started at `3b24000a`, merged `f413e615` for the scope change); purpose: lane D → D1 (321 Accessibility, Device, Usability rows) plus deep accessibility; starting SHA `3b24000a`; destination `ccr-864109a0-wy4gpp` (Q18 merges into MM/development).
- Target `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview READY `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa` https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app (HTTP 200, 0.50 s), backend parentplus-dev (zcgcnycnanqkbdlwojln). Production not touched.
- Browser: Playwright headless, `/usr/bin/google-chrome --no-sandbox`; axe-core via @axe-core/playwright, tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa. Scripts were ad hoc Node drivers (sign-up, sweep, keyboard journeys, perf, offline); the reusable pins are in `e2e/qa-hosted/q22-cross-cutting.spec.ts`.
- Real backend for every signed-in screen (no fixture transport, except the pinned spec, which uses the fixture so it can run on every merge without writes).
- Scope change (Q18, mid-run): rows became lane D1; parity, performance, visual/responsive/compatibility moved to Q29. Evidence already captured for those is kept here for Q29 to reuse (listed below); no new parity/performance work after the change.

## Expected results (fixed before running)
Pack `expected_result` per row (standard wording per test type), V4 prototype behaviour (Menu aria-label, Enter submits, offline wording, views), WCAG 2.2 AA. Rules: axe serious/critical on the mapped screen = FAIL; screen reader / real device / first-time-user parts = NOT RUN with reason; UI PASS/FAIL carry a `<test_id>--<step>.png`.

## Results (testing/archive/2026-12-06/Q18-D/results.csv, also written in place into testing/test-pack/scenarios.csv)
321 rows: PASS 14, FAIL 96, NOT RUN 211, BLOCKED 0.
- FAIL by issue: QA-DEF-2209: 47; QA-DEF-503, QA-DEF-504: 17; QA-DEF-504: 16; QA-DEF-2209, QA-DEF-504: 12; QA-DEF-2210: 2; QA-DEF-2209, QA-DEF-503, QA-DEF-504: 1; QA-DEF-2205: 1.
- PASS: keyboard-only journeys completed (sign-in, sign-up, onboarding, create class + save attendance, edit batch fee), 200% zoom on sign-in/sign-up/forgot, axe-clean screens for labelled/axe rows (P1.1 sign-in), spotlight/needs-you names, Fees axe.
- NOT RUN reasons: Usability (57) ORACLE-MISSING first-time participant; screen reader half of 'announced' rows (no AT in sandbox; axe was 0 so no FAIL); keyboard flows not completed end-to-end; real device rows; screens not reachable without data (share kit, trials, make-ups, reactions, media, receipts not axe'd).

## Screens reviewed (43, REMARKS.csv has 6 categories each)
Coach: sign-in, sign-up, forgot password, onboarding, Today, bell/Needs you, Schedule, Post, Students, Fees (monthly invoices, record fee, confirm dialogs), attendance, batch detail/edit, Menu and all 21 destinations (Families, Workshops, All coach journeys, My Teaching Path, Child cards, My Class Page, Waitlist, My Week, Packs, Quick start, Reports, Messages and announcements, Updates, Trials, Batches, Profile and verification, Listing, Staff and roles, Support and safety, Settings and account, Activity history), offline state.
Parent: sign-in, sign-up, forgot password, first-run family setup, Home, Week, Together, Explore, child view, Log a family moment sheet, My family setup sheet, Connect a coach sheet, Add child sheet (with empty-name error).
Parent has no separate messages or settings screen: "From coaches" card on Home and "My family setup" sheet are the nearest.

## axe per screen at 390x844 (ms = action to settled, req = requests during it; sizes = overflow px per viewport)
| App | Screen | ms | req | axe violations | targets <24px | overflow by size |
|---|---|---|---|---|---|---|
| Coach | sign-in | 1708 | 3 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | forgot-password | 378 | 0 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | sign-up | 0 | 0 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | today | 12774 | 44 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | schedule | 4282 | 17 | label-content-name-mismatch:seriousx1 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | post | 363 | 5 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | students | 367 | 6 | label-content-name-mismatch:seriousx3 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | fees | 355 | 6 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | bell-needs-you | 2664 | 8 | label-content-name-mismatch:seriousx5 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu | 368 | 0 | label-content-name-mismatch:seriousx11 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-families | 373 | 3 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-workshops | 331 | 1 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-all-coach-journeys | 346 | 0 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-my-teaching-path | 353 | 8 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-child-cards | 368 | 5 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-my-class-page | 345 | 5 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-waitlist-and-seats | 344 | 3 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-my-week | 356 | 3 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-packs-terms-camps | 349 | 6 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-quick-start | 458 | 43 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-reports | 357 | 1 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-messages-and-announcements | 335 | 2 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-updates | 357 | 5 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-batches | 386 | 5 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-profile-and-verification | 383 | 1 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-listing | 333 | 1 | 0 | 0 | 390x844:ovf0 |
| Coach | menu-staff-and-roles | 371 | 6 | aria-required-attr:criticalx2 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-support-and-safety | 389 | 2 | label-content-name-mismatch:seriousx1 | 0 | 390x844:ovf0 |
| Coach | menu-settings-and-account | 366 | 2 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Coach | menu-activity-history | 361 | 1 | 0 | 0 | 390x844:ovf0 |
| Parent | sign-in | 1621 | 3 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | forgot-password | 386 | 0 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | sign-up | 0 | 0 | 0 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-home | 5122 | 14 | aria-required-children:criticalx2, label-content-name-mismatch:seriousx4 | 4 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-week | 351 | 0 | aria-required-children:criticalx2, label-content-name-mismatch:seriousx3 | 2 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-together | 395 | 0 | aria-required-children:criticalx2, label-content-name-mismatch:seriousx3 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-explore | 340 | 0 | aria-required-children:criticalx2, label-content-name-mismatch:seriousx3 | 0 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-child-view | 365 | 0 | aria-required-children:criticalx2, label-content-name-mismatch:seriousx4 | 4 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-log-moment | 386 | 0 | aria-required-children:criticalx2, label-content-name-mismatch:seriousx4 | 5 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-family-setup | 370 | 0 | aria-required-children:criticalx2, label-content-name-mismatch:seriousx5 | 5 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |
| Parent | parent-connect-coach | 359 | 0 | aria-required-children:criticalx2 | 5 | 390x844:ovf0 360x640:ovf0 768x1024:ovf0 1280x800:ovf0 195x422:ovf0 320x568:ovf0 1440x900:ovf0 844x390:ovf0 |

Extra axe: attendance screen 0; sign-in error, sign-up mismatch error, Fees record-fee error state 0 (errors in role=alert); Parent Add child (empty-name error) aria-required-attr critical x6 + aria-required-children x2; Parent moment sheet aria-required-children x2. No colour-contrast violation anywhere. axe target-size (2.2) flagged nothing; own measure flags Parent text buttons under 24 px.

## Keyboard-only
- Coach: sign-up (1-3 Tabs per field) → onboarding → Today; Quick start class by keyboard; attendance radios by Tab + Enter, saved; Students > Batches > Edit batch fee > Save; Fees > Create monthly invoices > confirm; Record fee (error path then UPI ₹1,500) > confirm. Fee recorded.
- Parent: sign-up (mismatch error then fix), family setup, Add child (empty error then Tara), Log a family moment saved, sheets: focus to Close on open, trapped, returned on Escape/Close.
- Findings: Space never activates (2203); Enter in password (2206); focus to page root after confirm/save (2210); no skip link (Students tab 38 Tabs from Today top; first Tab stop is an unnamed root container); focus ring visible everywhere checked; no traps.
- Reduced motion: no CSS/Web animations on Coach Today or Parent Home with or without prefers-reduced-motion; screens static after load (pixel diff 0 over 1 s).

## Sizes
360x640, 390x844, 768x1024, 1280x800, 320x568, 1440x900, 844x390 landscape, 195x422 (200% zoom): page overflow 0 everywhere; only sideways content is the Schedule day strip (scroller by design). 200% zoom clips header and tab labels (2209). Parent Add child at 1280x800: Save child off-screen (502).

## Performance (captured before the scope change; for Q29)
| Load | usable ms | TTFB | DCL | FCP | requests | transfer B | decoded B |
|---|---|---|---|---|---|---|---|
| / normal | 625 | 282 | 508 | 544 | 4 | 743006 | 2198103 |
| / 400kbps-400ms | 16803 | 695 | 10945 | 10972 | 4 | 743009 | 2198103 |
| / fast3g | 6657 | 1106 | 4332 | 4352 | 4 | 743032 | 2198103 |
| /parent normal | 712 | 385 | 603 | 624 | 4 | 743020 | 2198103 |
| /parent 400kbps-400ms | 16905 | 866 | 11066 | 11092 | 4 | 743026 | 2198103 |
| /parent fast3g | 6400 | 848 | 4079 | 4104 | 4 | 743050 | 2198103 |
Sign-in → Today tab 1.3-2.3 s, idle 3.3-4.6 s, 59 requests; Parent Home 1.3 s, idle 2.3-2.5 s, 17 requests; tab switches 0.33-0.40 s with 0-8 requests. Network drop during Add follow-up: refused with banner, input kept, no loss or duplicate (wording defect 2204).

## Evidence for Q29 (kept, not extended)
- Parity pairs: screenshots/PARITY-<screen>--proto.png and --app.png for 33 coach screens (v4 prototype driven by its data-cov hook) and 6 parent screens (Aurora); text dumps summarised in REMARKS (Visual and prototype parity). Gaps seen: Today no name/no compass; Schedule action buttons; Post layout (508); Fees months (507); Menu mislanding and "Not built yet" pages (2208); Settings missing time zone/reminders/quiet hours; Parent Week/Explore far simpler than Aurora.
- Performance: screenshots/Q22-PERF-*.png and the table above; offline: Q22-OFFLINE-*.png.

## Console / network failures
No console errors and no HTTP >=400 during the sweeps. One `net::ERR_ABORTED` on `/rest/v1/academies` right after sign-up (2201). Expected 400 on wrong-password sign-in.

## Checks
- `e2e/qa-hosted/q22-cross-cutting.spec.ts` on the preview: 6 expected-fail pins fail as expected, 201/506 regression passes, 2205 skipped under the fixture; control run with Q22_NOFAIL=1 shows each pin fails for its stated reason (not a locator error), except 2205 (fixture renders no staff form).
- `npm run check` (6 Dec, this branch): passed, exit 0. typecheck ok; vitest 289 files, 2954 passed + 2 expected fail; component 108 files, 790 passed; check:docs 530 files 0 problems; check:v4-register OK.

## Leftover fictional data (parentplus-dev; app offers no account delete)
Coach accounts qa-q22-r1..r6-coach@example.test (r2: "QA Q22 Delta Academy", class Delta U10 Football 6 Dec 18:00, students Ria/Aarav/Kabir Fictional, 2 follow-ups "Q22 offline follow-up …", "Q22 double tap …", "Q22 keyboard follow-up"; r6: "QA Q22 Keyboard Academy", class Kb Chess Club 6 Dec 19:00, Mira/Dev Fictional, attendance saved, batch fee ₹1,500, 2 invoices 2027-01, manual UPI payment ₹1,500 for Mira 2026-12; r1, r3, r4, r5: no academy). Parent accounts qa-q22-r2-parent (family "Delta Fictional Family", child Ria Fictional), r3-parent (parent Asha Fictional, family "Delta Second Fictional", child not saved because of 502), r7-parent (Kb Fictional Family, Tara Fictional, one moment 20 min). Cleanup needs the write workflow / SUPABASE_DEV_QA_SECRET_KEY.
