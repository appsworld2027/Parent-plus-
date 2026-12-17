# Lane Q93: accessibility-w2 (NF-01 to NF-08), with experience and cross-role flow rows

Build under test: MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0 (V4+ on by default). Preview https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app (dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe), backend parentplus-dev. Run 17 Dec 2026, headless Chromium (Google Chrome), axe-core 4.x (WCAG 2.1 A/AA + best-practice), 390 px main, 1024 and 1500 for NF-01, 195x422@2x for NF-06. Fictional data only. Accounts signed up through the app UI: qa-q93-coach@example.test (owner, 3 children, one class, page published at /c/pune-art-corner, UPI payee, Rs 1,500 fee, December invoices) and qa-q93-parent@example.test (one child, connected to the coach after approval). The 7 founder seed accounts were not used.

## Result (RESULTS.csv, 88 rows)
PASS 38, FAIL 43, BLOCKED 2, NOT RUN 4, NOT APPLICABLE 1. 28 defect drafts (DEFECT_DRAFTS.csv): 16 S3 (one of them is the critical axe item), 12 S4; no S1/S2. No privacy or money-loss impact; one money-adjacent copy item (D25).

## Headlines for the build team (P125)
1. One critical axe violation: Add a student Proficiency radios have no aria-checked (D01, one-line fix in src/roster/RosterScreen.tsx line 344).
2. Retests of the 6 Dec accessibility defects on this build: QA-DEF-504 (label-in-name) FAIL, 2203 partly fixed (tabs and radios take Space, checkboxes do not), 2205 PASS, 2202 PASS, 2209 FAIL (worse: header wraps one letter per line), 2210 FAIL (focus falls to BODY after every save), 6201 FAIL (Cancel class panel).
3. Keyboard-only parent approval is a trap: Space does not tick the checkbox, Tab then lands on "Wrong child: reject", Enter rejects at once with no confirmation (D02, D03).
4. Toasts are not announced and last about 3.5 s (D04). Forms never set aria-invalid (D18). No landmarks or skip link, every heading is H1 (D08).
5. Hindi selection changes only the settings chips; html lang stays en and core screens stay English (D13).
6. Slow loads have no progress or retry: Make it yours blank up to 17 s, page editor "could not load" with no button, sign-in hangs over 60 s (D15).
7. Good news: contrast passes for all six themes (NF-07), reduced motion is fine (NF-08), parent dialogs trap focus and close on Escape, offline banner is announced, public page /c/<slug> is served and accessible (QA-DEF-6308 not reproduced on this build), coach to parent invoice and invite flows work end to end.

## Coverage against the plan rows
| NF | Planned | Ran | Notes |
|---|---|---|---|
| NF-01 | axe on every V4 coach screen at 390/1024/1500 | 19 rows: 77 coach audits (5 tabs x 3 widths, 20 menu screens at 390, 8 at 1024/1500, forms, attendance, profile, fees screens) + auth screens | FAIL on label-in-name, critical radios, scrollable regions, structure |
| NF-02 | V4+ screens | 15 rows: Today, persona, reminders, FAQ, insights, page editor, assets, feedback studio, roadmap at 390 | NOT RUN: schedule-change preview, simulator, report preview, downloads (blocked by D16), 1024/1500 for V4+ screens other than Today |
| NF-03 | parent app + public page | 10 rows + 2 cross-role flow rows | Parent feedback card NOT RUN; pay dialog and claim-paid BLOCKED (backend) |
| NF-04 | keyboard per persona | 10 rows | Claim paid BLOCKED |
| NF-05 | names, roles, states | 9 rows | |
| NF-06 | 200 percent zoom | 6 rows | OS large text NOT RUN |
| NF-07 | contrast | 9 rows | light mode NOT APPLICABLE |
| NF-08 | reduced motion | 3 rows | |
The planned "20-batch and 500-student fixtures" were not created (not needed for any a11y row run; large-roster effects are only inferred in D14). Time box ended before parent feedback, simulator and downloads.

## Honest limits
- Backend was slow and sometimes unresponsive under shared load: sign-in took 2 to 9 s via REST and hung over 60 to 90 s on about 6 of 40 app sign-ins; my helper retried (3 times). Every FAIL that depends on a load (NF02-13) is a UI-state finding, not a verdict on backend speed. The two BLOCKED rows are two parent sign-ins in a row that never completed in 90 s (scripts/pa13.out).
- Each FAIL on a static property (axe node, role, aria) was observed on at least two audits or screens. Keyboard FAILs (D02, D03, D05, D06) were seen in one scripted run each plus code reading; the one-more-rerun rule was met for D02 (two runs, two controls) and D05 (four surfaces), not for D03 and D06 (single run each). The verifier lane (Q100) should re-run D03 and D06 first.
- axe cannot judge colour on glyph-only icons (4 to 6 "incomplete" per screen); I scanned text colour manually instead. Screen-reader speech was not heard: names and roles come from the Chromium accessibility tree and DOM.
- NF-06 uses 200 percent zoom emulated as a 195x422 viewport at DPR 2; only the Today and Fees screenshots were reviewed by eye, the rest by metrics.
- The Hindi rows overlap a Hindi/i18n lane; I record only the lang attribute and coverage facts.
- I tapped Reject once while testing keyboard approval, which rejected the QA child's first connection; I issued a second invitation and approved it with a click (both are fictional).
- The page-editor guard "Do not name children" fired because my fictional link name contained the learner tokens "qa" and "q93"; it is a test-data effect, the finding is only that the error is not tied to a field and the message is vague.
- The "Try again" publish message came from my empty-form attempt; a valid form published correctly.

## Where things are
RESULTS.csv, DEFECT_DRAFTS.csv, scripts/ (lib.js, mk*.py and every probe), evidence/ (audit-*.json per screen with every axe node, screenshots named by row, console-outputs.md).
