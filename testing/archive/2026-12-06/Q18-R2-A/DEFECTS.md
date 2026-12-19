# Claude QA | Q38 | Coach login, Today, voice (R2) — defects (lane folder Q18-R2-A, prefix QA-DEF-33xx)

Commit seen on: `df501d016bc8cc68154e77939e5735f4c1d037e6` (preview `dpl_EWbeB35HCjg37HooM7o2tdiR3T8n`, backend parentplus-dev). Fictional accounts only. "Suspected file" is a pointer for the P28 fix lane, not a diagnosis.

| ID | Sev | Summary | Steps | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|
| QA-DEF-3301 | S3 | Auth service accepts passwords shorter than the 15-character rule | POST /auth/v1/signup with the publishable key, a fictional address and a 14-character password (app bypassed) | SU-12: the service refuses it | 200, account and session created; the app itself refuses (rule shown "Use at least 15 characters") | testing/archive/2026-12-06/Q18-R2-A/scripts/out/login-steps.jsonl (step su12, token redacted) | Supabase Auth settings on parentplus-dev (minimum password length); add to the DEBT-21 launch list |
| QA-DEF-3302 | S4 | Fee plan helper treats a blank sibling discount as 0 | Fees > Fee plan > helper Monthly 1500; clear "Sibling discount percent" | TEST_DATA D-46: blank is refused with a plain message | Proposal shown as if no discount; no message (all other invalid values refused correctly). May be a TEST_DATA issue: decide which is right | testing/archive/2026-12-06/Q18-R2-A/screenshots/coach-plus-week-fees-unwell-X-015--01-discount-51.png | src/fees/FeePlanCard.tsx (discount parse) or docs/product/coach-plus-week-fees-unwell/TEST_DATA.csv |
| QA-DEF-3303 | S4 | Today's class summary and tiles stay stale after "I cannot teach today" cancels a class | Today with 2 classes (16:00 ended, 23:30 upcoming) > I cannot teach today > Cancel today's classes | Summary shows 1 cancelled straight away (My week already does) | Card says "1 class cancelled" but "Today's classes … 2 classes · 0 cancelled" and the "0 Cancelled" stat stay until reload | testing/archive/2026-12-06/Q18-R2-A/screenshots/coach-plus-week-fees-unwell-X-031--01-after-double-tap-confirm.png | src/classes/UnwellCard.tsx onChanged -> Today classes summary refresh |
| QA-DEF-3304 | S4 | "1 classes · 1 cancelled" plural error on Today | After the cancel above, reload Today | "1 class · 1 cancelled" | "1 classes · 1 cancelled" | testing/archive/2026-12-06/Q18-R2-A/screenshots/coach-plus-week-fees-unwell-X-002--01-today-after-unwell-reload.png | Today's classes summary text |
| QA-DEF-3305 | S3 | A bad email link opened while signed in shows no M13 message | Signed-in coach; open <preview>/callback?module=coach&code=<invalid> in the same tab | SS-10: M13 "This link could not be used. Request a new one…" and the session stays signed in | Session stays signed in (correct) but no message at 2.5 s or 10 s; the coach is not told the link failed. Locked acceptance SS-10 (fixture) passes, so the hosted path differs (e.g. no stored verifier for the code) | testing/archive/2026-12-06/Q18-R2-A/screenshots/login-session-stability-X-010--03-bad-link-later.png | src/auth/AuthProvider.tsx callback handling when signed in |

## Known defects re-seen (not re-filed)
| ID | Outcome here | Evidence |
|---|---|---|
| QA-DEF-1912 | Reproduces: "3 children need feedback" opens a generic Post form | testing/archive/2026-12-06/Q18-R2-A/screenshots/coach-needs-you-X-002--02-tap-row-390.png |
| QA-DEF-2403 | Reproduces: header " · Owner" without coach name | testing/archive/2026-12-06/Q18-R2-A/screenshots/coach-needs-you-X-001--01-today-390.png |
| QA-DEF-2804 | Reproduces: service accepts "passwordpassword" (leaked-password protection off) | testing/archive/2026-12-06/Q18-R2-A/screenshots/login-signup-password-rules-X-010--01-common-password.png |
| QA-DEF-2202 | Reproduces: menu button named "Open support and diagnostics" | scripts/out/today.json |
| QA-DEF-1907 / 2206 (fixed per Q18) | Not re-tested (Enter key) | — |
