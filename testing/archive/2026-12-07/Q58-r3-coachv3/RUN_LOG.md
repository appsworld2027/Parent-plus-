# Q58 coachv3, QA round 3 run log

Target: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app (Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, MM/development c29fc28f). Start 2026-12-07 12:56:54 UTC (logs/start.txt). The sign-in screen loaded over HTTP 200 at the start; later runs used the same URL only (never production, never the branch alias).

Status: this is a continuation of an earlier attempt that ran past the 3.5 hour budget. Results from logs/results.jsonl were finalised on 2026-12-07 about 16:30 UTC by scripts/finalize.py. No new rows were started after the budget ended.

## Counts (results.csv, 111 rows)
PASS 59, FAIL 14, BLOCKED 2, NOT APPLICABLE 0, NOT RUN 36.
NOT RUN: 29 rows not reached ("round 3 budget: not reached by Q58"), plus 7 rows with a specific reason (5 carry rows needing a real phone, a first-time participant or a physical screen reader: coach-v3-menu-toast-SC-015, coach-v3-nav-today-SC-014, coach-v3-students-parity-SC-022, coach-v3-topbar-today-tiles-SC-013, coach-needs-you-X-018; coach-w1-families-SC-020, which needs two physical phones and real push although hosted legs ran in two browser contexts; coach-v3-post-contract-Q7-013).
BLOCKED: coach-v3-students-parity-SC-023 (expected result is a build-list reference, no observable oracle), coach-w1-families-SC-017 (real push delivery needs a device).

## Accounts created (e-mails only)
Coach, second coach, parents and staff accounts were created through app sign-up with the qa-r3-q58-<role>@example.test pattern (qa-r3-q58-staff@example.test is the one named in the logs); academy "Fictional R3 Q58 Studio" and a second own academy for single-child cases. Passwords were kept in /tmp only, never in the repository. The Q44 big academy was used read-only plus the allowed Big Batch 07 (screenshots big--*).

## Scripts (scripts/)
Playwright drivers copied from Q51/Q50 (lib.mjs, driver.mjs). n_* = Needs you rows (timezone legs with page.clock, archive, leave dates, retry, big academy), t_* = Today/follow-ups, mn* = menu, toast and profile limits, post*/po_* = Post contract (including two-device concurrency), stf* = staff role probes, sec*/sx* = REST probes with page session tokens (signed out, other academy, parent, staff), w5* = Workshops, c2_*/f_fam*/s_* = families, invite, approval and claim flows, proto*/nav* = v4 prototype pairs and navigation parity (screenshots setup--proto-*), rec.py = result recorder, remark.py = remark recorder, finalize.py = builds the CSV files.

## Method notes
- Faults: page.route abort/fulfill and delay for retry and failure rows; page.clock with timezoneId Asia/Kolkata and device-zone variants for coach-needs-you-X-010 and X-011.
- Read-only SQL: SELECT only on zcgcnycnanqkbdlwojln scoped to my two academies, counts and integrity checks in logs/sql-needs-you.txt (duplicates, mismatches and orphans all 0).
- Security probes: logs/sec1.txt, sec-staff.txt, sec-sched.txt, sec-w5.txt (signed out 401, other academy and parent get 0 rows).
- Vitest output for unit rows: vitest/.
- A "route already handled" error in logs/driver.out came from overlapping route handlers in the driver, not from the app.

## Defects
New: QA-DEF-5801, 5803, 5804, 5805, 5806, 5807 (DEFECTS.csv). The silent cut at field limits matches existing QA-DEF-3401 and 3502 (and 2402), cited in issue_id instead of a new id. Staff defect 5805 (S2) is the most important: a coach-role staff member sees no data for the assigned batch.

## Limits
Headless Chrome only; no physical phone, Safari or Firefox; no real push. Load average was above 3 on a shared machine at times (performance rows note this). Not covered: the 29 rows listed as budget NOT RUN in results.csv.
