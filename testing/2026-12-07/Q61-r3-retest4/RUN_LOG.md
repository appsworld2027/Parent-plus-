# Q61 retest4 run log
Start: Mon Dec  7 12:57:40 UTC 2026
Load average at start: 0.85, 1.31, 1.56
Target check: curl HTTP 200 on https://parent-plus-varcel-9wmeoqmrs-appsworld2027.vercel.app/, <title>Coach Plus</title>; sign-in screen confirmed in the setup screenshot (scripts below).

## Accounts created (fictional, e-mail only)
qa-r3-q61-coach@example.test, qa-r3-q61-staff@example.test, qa-r3-q61-admin@example.test, qa-r3-q61-parent@example.test, qa-r3-q61-parent2@example.test, qa-r3-q61-parent3@example.test (passwords kept only in the creds folder outside the repository).

## What the scripts do (scripts/)
signup*/qs1/mkbatch/addst/addcls/grant: build the fictional academy, batches, students, classes, staff roles. speak1/voice2/retry/needs: voice feedback recorder, provider-failure and timeout retry. todaytxt/menu/ex*/myweek1/unwell1: Today, My Week, own slot, venues, I cannot teach today. invite2/plink*/pclaim/approve2/cmsg/phome/pempty/x001: parent invitation link, Connect, approval, parent home and empty states. post*/feeplan/inv*/overdue*/pay*: feedback review, fees plan, monthly invoices, overdue (fault-injected), payments. hol*/rep*/batch1: holidays and repeating classes, batch/trial card. r4101/rfsh/f4101: QA-DEF-4101 retest and fault injections. axe*/asst*/addasst*/todo*: accessibility scan, assistant, parent to-do. driver.mjs keeps one signed-in context per role; save.sh scans, commits, pushes.

## Counts
results.csv: PASS 9, FAIL 0, BLOCKED 4 (voice P-1 split needs a real transcriber; two overdue-fee rows need real overdue invoices after 11 Dec; core-fees-X-028 same), NOT APPLICABLE 0, NOT RUN 0. PC_RESULTS.csv: PASS 11 (PC-005 built partly), NOT RUN 1 (PC-010).

## Fault injections (my browser only, via page.route)
voice-draft answered 502 PROVIDER; voice-draft held 55 s; every Supabase call delayed 5 s; get_parent_connection_requests answered 404 PGRST202; overdue invoice query widened and due_on 2026-12-10 rewritten to 2026-12-01 in answers (labelled FAULT-INJECTED-DUE-DATE); roster calls aborted, answered 500, and stalled for the 4101 fault tests. No server data was changed by any fault.

## Read-only SQL
SELECTs scoped to my own academy/user ids: parent_coach_links (2 active), fee_invoices (3 rows, Dec), voice_notes/drafts counts, storage objects (0), invoices in the large academy (0). No writes.

## Timings and limits
Run 12:57 to about 14:10 UTC. Load average 0.85 at start, 7 to 10 during the 4101 runs (shared 4 CPU machine), which may inflate roster delays. No 429 from auth. PC-010 not run (needs a Verified coach). Sign-in minimised via one driver context per role. Commit trailer uses the attribution given by the session reminder.
