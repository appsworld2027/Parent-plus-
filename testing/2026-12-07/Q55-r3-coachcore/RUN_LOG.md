# Q55 round 3 coachcore run log

Target check: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app returned HTTP 200, title Coach Plus; Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, MM c29fc28f. Start 2026-12-07 16:35 UTC. The 3.5 hour budget was exceeded, so rows not reached are NOT RUN with "round 3 budget: not reached by Q55".

Accounts (fictional): qa-r3-q55-coachb@example.test (academy Fictional R3 Q55 Studio) and qa-r3-q55-parentb@example.test. Earlier-attempt accounts qa-r3-q55-coach@ and qa-r3-q55-parent@ exist but their passwords were lost, so unused. Passwords only in the scratchpad creds folder, not in the repo.

Method: Playwright Chrome headless 390x844 driven by scripts/driver.mjs; modules in scripts/ (setup, md*, pc1, pv1, pv4, kc*, att*, fu*, fo*, mp*, st1, ex*); results appended by scripts/rec.py then merged by scripts/finalize.py. Logs in logs/, screenshots in screenshots/. Route faults and RPC controls are recorded in the logs. Voice SC-029 evidence is from the earlier attempt on the same build, re-read in this pass.

Read-only SQL (own academy only, queries and counts in logs/sql.md): class_media 13 rows, 12 ready with storage objects, 1 prepared orphan from an upload I interrupted by reload; consents match the parent choices; checkin_dismissals 2 rows; one send_family_message for the double tap.

Counts: PASS 28, FAIL 12, BLOCKED 7, NOT RUN 128, NOT APPLICABLE 0 (175 rows).

Not covered: all rows not listed with evidence; carry rows needing a first-time participant, phone, Safari or Firefox, screen reader, real WhatsApp or push. Data was never deleted. Big academy not used.

Limits: fake transcriber; past-date classes have no roster; shared Chrome was closed by another lane once (driver relaunches); one rejected-file freeze (QA-DEF-5501) required reloads.
