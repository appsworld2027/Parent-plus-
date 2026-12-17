# Q110 retest-w1a-defects: lane report

Build under test: MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0 (V4+ on by default), preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev. Run 17 Dec 2026 (UTC), accounts qa-q110-* only. Output: RESULTS.csv (45 rows), RETEST.csv (38 defects, verdict + proposed fix + test), DEFECT_DRAFTS.csv (9 new findings), scripts/, evidence/.

## Result in one line
38 defects retested: 29 STILL FAIL, 7 FIXED ON THIS BUILD, 2 NOT REPRODUCIBLE (changed), 0 BLOCKED. All 13 UNVERIFIED defects now have a verdict.

## By severity (original S2 first)
| Sev | Still fails | Fixed | Not reproducible |
|---|---|---|---|
| S2 (5) | 6324 voice-retention open to anon; 6343 signed media URL works signed-out inside 60 s | 6307 feedback studio; 6308 guest page; 6323 SQLSTATE 40001 hang | |
| S3 (11) | 9 | 6314 absurd fee | 6328 prefs self-enable (moot) |
| S4 (22) | 18 | 6312, 6335, 6344 | 6311 |

## Special attention items
- 6307 (feedback studio): FIXED. "Make progress visible" shows with no per-coach flag. Caveat: the Post update screen is blank for 4-30 s and in 2 of 4 runs ended in "Observations could not load" (ND-4).
- 6308 (/c/<slug>): FIXED, guest page serves at 390/360/1280. But it took about 8 s on first paint and once showed "could not load" (public_coach_page_v2 500 x2 in 8 calls, up to 30 s) (ND-1).
- 6328 (coach_persona PATCH): NOT REPRODUCIBLE as escalation. src/space/flag.ts now ignores prefs (empty env = on for all), so the key is inert. The REST PATCH still stores any prefs key (residual hardening).
- 6313 got WORSE than logged: Return to original V4 look never changes Today (not after reload, not after a fresh sign-in); only PersonaSettings reads originalLook.
- Q73 rows: J5-13R STILL FAILS (=6309), J6-11 and J6-11R FIXED (=6312), J8-11R STILL FAILS (=6313).

## What ran
- API level (Node, REST/RPC/Edge/Storage as owner A/B, admin, flag-off coach, parent A, anon): 6320-6334, 6338-6343 and the permission cases. Scripts a1-a13, r*.mjs.
- UI level (Playwright, chrome, 390 px main, 360 and 1280 spot checks): coach Today, Insights, Your own page (share), Settings personal style, Write feedback, Students add/duplicate, Fees/invoice/receipt, new-coach sign-up and onboarding; parent Home, Fees pay and I have paid, From coaches tabs, signals on an ended class, offline refresh, 401 on message send; signed-out guest page.
- Cross-role flows walked: coach records Rs 400 cash -> parent sees Fees; parent "I have paid" -> coach confirm_upi_claim -> invoice balance 0 -> parent Receipts (still "No receipts yet"); coach publishes feedback -> parent card (partly improved).

## What did not run, and why
- 6323: the confirm_upi_claim "Balance changed" half was not re-run (needs a fresh open claim at the moment of test); the create_fee_invoice half is FIXED.
- 6320: source-confirmed only. The guest FAQ had no timings (batch not on the public page in this run), so the duplicated seats sentence was not reproduced in the UI.
- 6310: UI showed "2 hours a week" (plural right); "1 hours" confirmed from InsightsScreen.tsx:23 only.
- 6335: the original Quick start screen no longer exists for new coaches (onboarding creates the first batch), so only the Add a student path was re-run.
- 6344: source-level only; no gymnastics coach account was created.
- 6311: the preview adds X-Robots-Tag: noindex (Vercel default), so crawler behaviour of a production host was not testable.
- Not covered: Hindi copy, keyboard focus order, screen-reader pass, real push/WhatsApp/payments (hard rule), other-lane items in JOURNEY_MATRIX / ADVERSARIAL_PLAN / NONFUNCTIONAL_PLAN / CHARTERS beyond the defect repros. This lane was scoped to the 38 defects plus the four Q73 rows; no charter time-box was run.

## Honest limits
- Backend latency during the run was high and variable (REST reads 0.3-3 s, public page RPC up to 30 s). Some FAIL/PASS UI results needed waits of up to 60 s; where a result differed between runs both are stated.
- A FAIL has one re-run only where noted (6309 3 runs, 6313 3 runs, 6307 4 runs, 6318 2 runs); API repros ran once (they are deterministic state checks) except 6330/6338 which share fixtures.
- Test data stays on parentplus-dev (accounts qa-q110-*, one parent link, one shared page, test media); no cleanup per rules.
- Not independent: this is the lane engineer's own retest; Q111 is the independent verifier.

## New findings (DEFECT_DRAFTS.csv)
ND-1 public page RPC slow/timeouts (S3); ND-2 list_pending_changes missing on dev (S3); ND-3 parent Schedule tab false empty text (S3); ND-4 Post update blank/no retry (S3); ND-5 tap targets under 44 px on Today (S4); ND-6 developer copy on sign-in (S4); ND-7 mandatory M/F gender on onboarding (S4); ND-8 coach invoice shows parent pay panel (S4); ND-9 parent signal cards have no time (S4).

## Fix proposals for P125
RETEST.csv column proposed_fix / suggested_test / p125_priority (1 = first). Suggested first batch: 6324 (one-line secret check), 6343 (shorter signed URL), ND-1 + ND-4 (reliability of the two screens that matter most), 6313 (dead control), 6315/6317/6336/ND-3 (parent money and schedule truth, one component), 6340 (role matrix), 6330/6326/6338 (enquiry and claim abuse controls).
