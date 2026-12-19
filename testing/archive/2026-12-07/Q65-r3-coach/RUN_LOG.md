# Q65 R3 coach wave 5 retest - RUN_LOG
Start: 2026-12-07 23:39:16 UTC; uptime: load average: 1.05, 0.37, 0.17
## Target check
- URL https://parent-plus-varcel-edaf0bakl-appsworld2027.vercel.app : HTTP 200, page title "Coach Plus", sign-in screen shown (screenshot in setup run). Backend parentplus-dev (zcgcnycnanqkbdlwojln). Expected build MM dbb83830 / dpl_GFJJHCq7ad3btnCydTcZkkJ8eZmB (as given by the brief; not independently provable from the page).
- Browser: Playwright chromium (/opt/pw-browsers/chromium), headless, 390x844 unless noted, Asia/Kolkata, en-IN.
## Scripts
Copied from Q61-r3-retest4/scripts into scripts/ (lib, driver, signup, grant, ...) and new ones written for this lane.
- Setup done (accounts: see below). Items executed so far: FIX-406, FIX-407, FIX-405, FIX-404.
- Backend auth/REST outage on parentplus-dev from about 00:14 to 00:29 UTC (token endpoint timed out >15 s, workspace load failed with references PP-4SOONQ-3/4, PP-ZE1O3Z-1, PP-8OL7PD-1); testing paused, driver restarted after recovery (not caused by a fault injection).
