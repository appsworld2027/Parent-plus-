# Q14 run log: Coach V1-V4 hands-on (6 Dec 2026, 03:00-03:55 UTC)

- **Session:** `Claude QA | Q14 | Coach V1-V4` (QA chain). Branch `qa/run-20261206-coach-v1v4` from `origin/MM/development` @ 4ad87d4e.
- **Target:** preview https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app (curl 200 in 0.64 s before the run), backend parentplus-dev (`zcgcnycnanqkbdlwojln`, from `config/public-client.json`). Real backend for every step; no fixture transport.
- **Browser:** headless Chrome `/usr/bin/google-chrome` driven by Playwright 1.65 scripts in `scripts/` (`run.mjs` signs in through the real UI in a fresh context for every script). Fake microphone (`--use-fake-device-for-media-stream`) for voice. Viewports 390x844 (default) and 1280x800 (onboarding, sweep). axe-core from `node_modules` for the accessibility sweep.
- **Raw per-script diagnostics:** `raw-log.jsonl` (sign-in time, request count, HTTP >= 400, requests slower than 1.5 s, console errors, failed requests, script error).
- **Prototype oracle:** `docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html` rendered locally (`scripts/proto*.mjs`, screenshots `PROTO-*`).

## Timings (measured)
| What | Result |
|---|---|
| Sign-in screen visible after navigation | 0.97 s |
| Sign-in tap to Today (typical) | 1.36-2.4 s (40 runs); 7.9-18.5 s between 03:34 and 03:42 UTC when DEV REST reads took 4-15 s (e.g. `academies` 11.0 s, `get_coach_feedback_reactions` 11.3 s, `batches` 14.8 s). No HTTP errors; latency only. |
| Sign-up / sign-in auth calls | 3.6 s from tap to message (includes fixed 2-3.5 s script wait); `/token` and `/signup` < 0.5 s |
| Quick start create (1 batch, 4 children, 1 class) | 7 POSTs, each 0.29-0.33 s |
| Attendance save | `save_class_attendance_checked` 0.52 s |
| Voice: stop to review | 7-10 s (`voice-draft` function 5.0-7.6 s); approve 4.2 s (`notify-batch`) |
| One-minute class: topics to preview | 3.4 s; whole flow incl. attendance about 9.4 s (budget 60 s) |
| Tab switches, menus | no requests over 1.5 s outside the slow window |

## Console and network
- Console: no page errors on any screen. Only warning everywhere: Supabase GoTrueClient `"lock" option is deprecated` (one per load).
- HTTP >= 400 seen only where expected: `/auth/v1/token` 400 (wrong credentials), `/auth/v1/signup` 422 `user_already_exists` (QA-DEF-1402) and 400 for an invalid email.
- Failed requests: only `net::ERR_INTERNET_DISCONNECTED` / `ERR_ABORTED` during deliberate offline tests and navigation.
- Script errors in `raw-log.jsonl` (`err`) are test-script selector mistakes, fixed and re-run; none is a product failure.

## Fictional accounts and data (run ids q14a..q14e)
| Account | Auth user id | Created data |
|---|---|---|
| qa-coach-q14a-a@example.test | 7e302aed-28d1-4b3b-861e-52baa3fbf484 | academy 283ff5f4-6696-4822-b9fc-4527bebe03f6 "QA-q14a-Academy"; batch c7d42fb9-face-4495-beba-61b2063c1b72 "QA Clay Juniors"; students Aarav, Kiara, Ria, Vihaan; classes 6 Dec 16:00 and 17:00, 8 Dec 17:00 and 17:30, 15 Dec and 29 Dec 17:00; attendance marks; observations (Ria voice note, Aarav/Kiara notices); 1 guardian media consent (Aarav) and 1 private class photo; 2 voice drafts left at review (could not be reopened, QA-DEF-1409) |
| qa-coach-q14b-b@example.test | 8d622c75-c018-4f9d-8ce9-6b712650916c | academy with a 100 x "B" name (no batches) |
| qa-coach-q14c-c@example.test | 3e232a29-eb5b-4f83-b992-bd166b89467d | none (Unicode password sign-up) |
| qa-coach-q14d-d@example.test | 6d626e7d-edca-4ee6-95fb-7f789c645da7 | none (offline then retry sign-up) |
| qa-coach-q14e-bypass@example.test | 038fce99-424d-4e4c-96a8-1e678dfc1359 | none (SU-12 bypass, QA-DEF-1405) |

**Cleanup:** the app offers no account or academy deletion to a coach, so the rows above remain (leftover list for the hosted cleanup workflow, same as QA-DEF-904). Removed through the app: holiday "QA Holiday" 2026-12-22, one discarded voice draft per discard test. **Credentials:** after testing, every account's password was rotated to a random value that was never written down and all its sessions were revoked (`PUT /auth/v1/user` then `/logout?scope=global`, all 200/204). Passwords that appear as test inputs in `scripts/` therefore no longer sign in. No tokens are committed (token-bearing temp files were deleted).

## Not run in this lane (reason)
- Unit, Component and Database rows: browserless layer, not this hands-on run (CI covers them).
- Two-device and second-academy probes, rate limiting (no hammering of hosted services), screen reader (no AT in sandbox), 200% text, 320/768/1440 widths, Safari/Firefox/real devices, 500-student data sets.
- Voice split cases S-20/S-21/S-22 and S-24 failure path: DEV runs the fake transcriber (DEBT-20), which returns one fixed sentence.
- Confirmation-email rows: suspended before launch (DEBT-21) -> NOT APPLICABLE.
- QA-DEF-501 re-check: needs a service-ended session with drafts.
