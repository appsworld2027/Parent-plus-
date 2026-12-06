# Q17 run log: cross-cutting quality (6 Dec 2026)

Lane `Claude QA | Q17 | Cross-cutting quality` (QA chain). Branch `qa/run-20261206-crosscut` from `origin/MM/development` @ `4ad87d4e`, own clone `/home/claude/qa-q17`. No product code, package files, `e2e/acceptance/**` or workflows changed.

## Preconditions (README section 0.2)
| # | Check | Result |
|---|---|---|
| 1-2 | Branch and commit | `MM/development` @ `4ad87d4e8995c72cd610d97208bcf52c0425ecf9` |
| 3 | Preview for that commit | `curl` 200 in 0.32 s; Vercel connector: `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D` READY, githubCommitSha `4ad87d4e…`, ref `MM/development` |
| 4 | Backend | `config/public-client.json` → `zcgcnycnanqkbdlwojln` (parentplus-dev); sign-up, sign-in and RPCs went there (HTTP 200) |
| 5 | Test data | Created by this run through the app's own sign-up, all `@example.test`: coach `qa-q17-coach-mxb99a2o` (academy "QA-q17 Fictional Tutors", class "QA-q17 Maths Grade 5" today 17:30, children Aarav QA, Diya QA, Kabir QA, one follow-up), coach `qa-q17-coach2-mxb9ltn5` (onboarding screen only, no academy), parent `qa-q17-parent-mxb9avgu` (family "QA-q17 Family", child Ria QA, one moment), parents `qa-q17-parent2-mxb9torc` and `qa-q17-parent2-mxba1zz8` (family "QA-q17 Second Family", child-sheet checks) |
| 6 | Browser | Headless Chrome `/usr/bin/google-chrome` driven by Playwright 1.65 (library mode, scripts in `scripts/`) |
| 7 | Network | Preview and Supabase reachable from the cloud sandbox |

**Real backend first:** every signed-in screen in this run used the real preview and parentplus-dev; no fixture transport.

**Cleanup NOT done:** the five fictional accounts above and their rows remain on parentplus-dev. Deleting Auth users needs the service secret, which this lane does not handle (see QA-DEF-904 for the earlier cleanup blocker). All names start with `QA-q17` / `qa-q17` so `qa_cleanup_parent_plus_run` or a later sweep can find them.

## What ran
| Area | How | Evidence |
|---|---|---|
| axe-core (WCAG 2.0/2.1/2.2 A+AA tags) | `@axe-core/playwright` from node_modules on 29 screens × 4 sizes (360x640, 390x844, 768x1024, 1280x800) plus 18 screens at 640x400 (200% zoom of 1280x800). Control pair: a known-bad page gave button-name, image-alt, html-has-lang, document-title, target-size, so the audit can fail | `evidence/audit.json`, `screenshots/Q17-CONTROL-known-bad--390x844.png` |
| Responsive | Same sweep: horizontal overflow, off-screen text, clipped text, targets under 24 px, unlabeled controls, and every control scrolled into view and hit-tested for being covered | `evidence/audit.json`, `screenshots/Q17-<screen>--<size>.png` |
| Keyboard | Coach and Parent sign-in tab order and focus ring; Enter in password; Coach tabs; Menu; class attendance order; Parent Add child and Log moment dialogs (trap, Escape, return focus); a moment saved by keyboard | `evidence/keyboard.json`, `evidence/keyboard-parent-dialogs.json`, `evidence/coach2.json` |
| Performance | Cold load of `/` and `/parent` on normal, fast 3G (1.6 Mbps / 150 ms) and 400 kbps / 400 ms through CDP `Network.emulateNetworkConditions`; navigation timing, FCP, request count, transfer size; sign-in to Today; tab switches | `evidence/perf.json`, `screenshots/Q17-PERF-01--*.png` |
| Network drop mid-action | Coach: add a follow-up offline, then online again. Parent: Refresh offline, then online | `evidence/offline.json`, `screenshots/Q17-PERF-03--*`, `Q17-PERF-04--*` |
| Prototype parity | v4 HTML and Aurora opened locally in the same Chrome, 16 Coach and 4 Parent views side by side with the app | `../../PROTOTYPE_PARITY.md` (Q17 section), `screenshots/Q17-PAR-*` |
| Defect re-checks | QA-DEF-1101, 1102, 503, 504, 505, 507, 508, 509 (+502, 201 seen in passing) | `DEFECTS.md` |

## Measurements worth knowing
- Bundle: one JS file 1.77 MB raw, 472 KB transferred; font 250 KB; 4 requests before sign-in.
- Sign-in usable: 0.70 s (Coach) / 0.60 s (Parent) normal; 4.9 s fast 3G; 16.5 s at 400 kbps.
- Sign-in to Today 1.37 s, first data 2.67 s, 56 requests to network idle; Coach tab switches 34-53 ms with 0-5 requests.
- axe: no colour-contrast violation anywhere; no unlabeled controls; no horizontal page overflow at any size.
- Signed-out screens (sign-in, sign-up, forgot, both apps): 0 axe violations at every size.

## Pack rows (test types accessibility, responsive/visual, performance, device): 399 owned, 398 written
| Status | Rows |
|---|---|
| PASS | 39 |
| FAIL | 63 |
| NOT RUN | 296 |
| Kept as before | 1 (earlier PASS row with no new evidence this run) |

NOT RUN reasons (in each row's `actual_result`): 99 the feature's screen was not reached (needs a connected coach and parent, deeper journey or an unbuilt screen); 91 need the 500-student / large data set (not seeded on shared DEV); 36 keyboard journeys not driven end to end; 26 screen-reader rows where axe was clean but no assistive technology exists in the sandbox; 20 need a real phone, real WhatsApp/share sheet, download, a founder walk or a second real account; 9 screens not in the 200% pass; 6 preconditions not created (observation history, overdue invoices, hosted migrations); 5 screens without a timing; 4 pixel or computed-style comparisons with V3 images. FAIL rows are screen-reader rows whose screen has a serious/critical axe violation (QA-DEF-503/504/1702), responsive rows hit by QA-DEF-1701/1703/502, 200% rows on Schedule (QA-DEF-1703) and two parity rows.

## Layer 2
29 screens × 6 categories = 174 lines in `REMARKS.csv` (remark or explicit "no issue found"). 268 pack rows carry the most relevant remark for their screen. Remarks never changed a status.

## Triage notes
- An early parent sweep showed Parent headers shifted left; root cause was the audit script's `scrollIntoView` leaving `scrollLeft` set (test defect). Fixed in `scripts/audit.mjs`, sweep re-run, affected screenshots replaced.
- The first Coach sweep's "class" capture stayed on Schedule (navigation by text missed); those captures were deleted and the class page was audited separately through "Attendance for …" (`scripts/coach2.mjs`).
- The date field shows mm/dd/yyyy because headless Chrome runs in en-US; logged as a remark, not a defect.

Used: session-handover (rules loaded), verification-before-completion (checks run and read before any claim). Not used: writing-plans, test-driven-development (no product code; QA run only).
