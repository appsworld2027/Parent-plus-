# Q44 lane R2-D defects (6 Dec 2026, commit df501d01, preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n)

Oracle: V4 prototype, Aurora, pack expected results. No cross-account or cross-family leak seen. Product code not changed.

## New defects
None filed (no QA-DEF-39xx). Two things are recorded as remarks only, because one did not happen again and the other may come from how the test data was seeded: (1) once, with the 500-child account, Post showed "Please wait for the save to finish." and the tabs would not switch for about 30 s; (2) the SQL-seeded 500-child roster shows "No attendance yet" for every child although 26,000 marks exist (REMARKS.csv, screens post and students).

## Re-checks of known defects on df501d01
| Defect | Result | Evidence |
|---|---|---|
| QA-DEF-2203 (listed fixed) | **Partly reproduces**: Space on a Coach bottom tab now works, but Space on a focused attendance radio ("Kabir Test: late", "Ria Test: excused") does not select it (aria-checked stays false); Enter does. Reopen for radios. | screenshots/QA-DEF-2203--space-on-radio.png, QA-DEF-2203--enter-on-radio.png, Q44-KBD-excused--marked.png |
| QA-DEF-2210 | Reproduces: after in-place save/confirm (attendance save, correction, safety note, leave batch, announcement, child report send, parent Mark as read) focus falls to document.body | data/kbd-*.json, screenshots/Q44-KBD-*--end.png |
| QA-DEF-2209 | Reproduces: phone 200% (195x422 CSS px, DPR 2) truncates the header and the Today/Schedule/Students tab labels; desktop 200% (640x400) is clean | data/z195-coach.json, screenshots/Q44-ZOOM200P-*.png |
| QA-DEF-504 | Reproduces: label-content-name-mismatch on Today 7, Unwell 4, Schedule 2, Students 4, Student profile 1, Menu 11, Families 4, Path 4, Quick start 7, Parent 3 per screen | data/audit-*.json |
| QA-DEF-503 | Reproduces: Parent Home, Explore, Week aria-required-children (critical, 1 node) | data/audit-parent-targets-parent.json |
| QA-DEF-2202 | Reproduces: ☰ named "Open support and diagnostics" | data/audit-coach-targets-coach.json |
| QA-DEF-2102 | Reproduces: parent quick signal for an ended class → POST send_parent_signal 403, alert "This could not be confirmed…" | screenshots/Q44-KBD-p-signals--sent.png |
| QA-DEF-2103 | Reproduces: parent attendance "2026-12-06 14:00 UTC · scheduled" for a completed 19:30 IST class | screenshots/Q44-A11Y-parent-home--390x844.png |
| QA-DEF-1909 | Reproduces: Send recovery email → "This request could not finish. Check your connection…" | screenshots/Q44-KBD-recovery--sent.png |
| QA-DEF-2207 / 1908 (fixed) | Fix confirmed: recovery copy is now "Let’s get you back in. We will email you a link to choose a new password." | screenshots/Q44-KBD-recovery--sent.png |
| QA-DEF-2904 | Reproduces with 500 children: Today 5.4-5.9 s first open, 2.8-4.6 s on return | data/perf-big-*.json |
| QA-DEF-2208 | Reproduces: My Teaching Path and Child cards open Students | screenshots/Q44-A11Y-path--390x844.png, Q44-A11Y-cards--390x844.png |
