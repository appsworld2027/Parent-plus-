# Q66 run log
Start: Mon Dec  7 23:39:03 UTC 2026
Load: load average: 0.86, 0.31, 0.15
Target: curl HTTP 200 on https://parent-plus-varcel-edaf0bakl-appsworld2027.vercel.app/, <title>Coach Plus</title> (sign-in screen confirmed in screenshot setup-coach--01).

## Accounts created (fictional, e-mail only)
qa-r3-q66-coach@example.test (owner, academy "Fictional R3 Q66 Studio", batch Clay Juniors with Ria/Aarav/Kiara Test), qa-r3-q66-parent@example.test (family of Ria Test), qa-r3-q66-parent2@example.test (family, child Dev Test linked to coach student Aarav Test). Passwords only in the creds folder outside the repository.

## Scripts (scripts/)
Driver and helpers copied from Q61/Q51 (lib.mjs, driver.mjs, signup, plink2, invite2, approve2, addcls, feeplan, inv1, pay1). New: psignup (parent sign-up), e1/e2 (trial enrol journey and same-name refusal), c502 (Add child sheet position and save), m509 (target sizes plus axe, colour radios), a504 (axe nodes), s6101 (invitation text capture), f409 (draft/share parent view), t (ad-hoc steps). Driver keeps one signed-in browser context per role; passwords only in the creds folder.

## Counts (FIX_RESULTS.csv, 7 items)
PASS 5 (FIX-2001, FIX-502, FIX-2205 / 509 / 2103, FIX-6101, FIX-409), FAIL 1 (QA-DEF-504 still open), BLOCKED 1 (FIX-5901 parts 2 and 3: no coach-facing batch size, cannot make a full batch or waitlist pair), NOT APPLICABLE 0, NOT RUN 0.
New defects: QA-DEF-6601 (parent sheets role=dialog without name, S3), QA-DEF-6602 (parent Fees stale after coach confirms, S3). Known gap P121 (Coach-role staff blank class names) not exercised: I used an Owner account only.

## Fault injections (my browser only, page.route)
list_parent_fee_invoices request aborted (parent2) to see "Fees could not be loaded" + Retry fees; route removed afterwards, Retry fees then loaded the invoice. Clipboard writeText stubbed and a QA overlay div added to screenshots for FIX-6101 (text captured from the Copy invitation button). No server data was changed by any fault.

## Read-only SQL
Not used (no SELECT needed; UI evidence was sufficient).

## Timings and limits
Start 23:38 UTC, last test about 00:05 UTC; load average 0.25 at start, 2.8 to 3.2 during runs. No 429 from auth. 12 sign-ins in total (coach, parent x2 sizes plus size contexts, parent2). The 05:00 class on 8 Dec was created and marked via the app so a finished class existed for FIX-2103 (a 7 Dec class could not be marked: students enrolled on 8 Dec). Push notifications for FIX-409 not testable (the 0610 announce path has no push yet). No Coach-role staff account was created, so the P121 gap was not exercised.
