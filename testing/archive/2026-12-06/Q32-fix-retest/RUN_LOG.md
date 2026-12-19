# Q32 run log - fix retest (voice), 6 Dec 2026

Claude QA | Q32 | Fix retest (voice), helper of Q18. Branch `qa/q32-fix-retest` from `origin/MM/development` at `df501d01`.

## Target
- Preview https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app (backend parentplus-dev, fictional data only).
- Deployed build: bundle `index-6ae336b30087cd19f329797ac951c9f8.js` contains `draftForNote` in the voice-draft catch and the request budget `voice-draft ? 45e3`, and the response headers carry `x-frame-options: DENY` (#331). So the preview includes #332 (`eaea80e3`, fixes `cf7ed697` QA-DEF-1903 and `7dba1c4b` QA-DEF-2701). Branch head at test time was `df501d01` (#333); the exact deployed SHA was not read from Vercel, so results.csv records the verified minimum `eaea80e3`.
- Headless /usr/bin/google-chrome, `--no-sandbox --use-fake-ui-for-media-stream --use-fake-device-for-media-stream` (fake microphone tone; the dev backend's fake transcriber returns a fixed sentence), microphone granted, 390x844. NODE_USE_ENV_PROXY=1.

## Account and password handling
- The app keeps its session in memory only (saved Playwright storage state held only a PKCE verifier and could not sign back in), and shell variables do not survive between tool calls here. So `scripts/driver.mjs` runs in the background, creates the coach with a password generated in memory (crypto random, never printed or written), and runs each test module in a fresh browser signed in as that coach. Deviation from the brief's `export Q32_PW=...`: same intent (no password on disk or in output).
- First attempt `scripts/signup.mjs` (run id r1406) created an account whose password was then lost with its process; it is left as fictional data (below).

## Method for crossing the client budget (QA-DEF-2701)
Playwright `page.route('**/functions/v1/voice-draft')` in `scripts/voice-run.mjs`:
- `hold:N`: forward the request to the real server at once (`route.fetch`), deliver its real answer to the app N s after the request.
- `late:N`: keep the request N s, then forward it to the real server (the server makes the draft after the app has given up). This is the residual case.
- `fail`: answer 502 without calling the server (control for the storage read).
CDP network throttling was not needed. Every run writes a request trace and a screen timeline to `scripts/traces/trace-<id>.log`.

## Runs (UTC)
| time | run | result |
|---|---|---|
| 14:53 | q32-probe, no delay | voice-draft 6.6 s, review at +9 s from Stop; draft 892c41fd left waiting |
| 14:54 | QA-DEF-1903 | Today Needs you "1 voice note draft to review" -> tap -> review of 892c41fd. 1904 count read on the same screen; 1902 run separately |
| 14:54 | 2701-a hold:25 | server itself took 26.6 s this time; delivered 26.6 s; no failure; review at +35 s |
| 14:55 | 2701-b hold:50 | server done 8.5 s; app aborted at 45.0 s (ERR_ABORTED); late draft reopened; review at +51 s |
| 14:56 | 2701-c late:47 | app aborted at 45 s, at +48 s "The draft could not be made. Your recording is kept. Try again." + "We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent."; server made draft 7cb7c2b9 at 53 s; screen unchanged 25 s later; Try again (route still delaying) aborted again at 45 s, then the late lookup found the draft and opened the review; Today: 4 drafts |
| 14:59 | 2701-d late:47, route removed before Try again | same failure text at +48 s, server draft 9ba3941e at 54 s; Storage list [] at 15:00:31 while the screen still says the audio is kept; Try again -> real server 200 in 10 s, same draft id, review opens |
| 15:01 | 2702 control (fail) | failure screen; Storage list shows 7ff5a756.audio (listing works) |
| 15:01 | 1905 close 3 s after Stop | draft call had reached the server; draft made, audio removed (Needs you 6) |
| 15:02 | 1905 close 0.3 s after Stop | tab closed before upload; no audio file, no draft |
| 15:03 | 1905 variant b | upload done, draft call kept from server, tab closed; 2 min 13 s later audio 54c9509d still present, no draft |

## QA-DEF-2701 residual (exact)
When the voice-draft request reaches the server late enough that the server finishes after the app's 45 s budget, the app shows the failure text claiming the recording and audio are kept, the late lookup runs only once (at abort time) and finds nothing, and the screen does not refresh when the draft appears seconds later; the audio is by then deleted, so "Your recording is kept" and "The audio is kept up to 24 hours" are false. Recovery works: Try again returns the same draft (idempotent 200, no 502 as in the original report), and Today Needs you lists the draft. "Delete this recording" in that state was not tried.

## Remarks (layer 2, not statuses)
- Trust, privacy and safety / Content and wording (Medium): after a late server draft the failure screen still says the audio is kept. Suggestion: on abort, poll `draftForNote` for a few seconds (or until the server budget plus margin) before showing the failure, or re-check when the failure screen is shown again.
- Performance and reliability (Low): the dev voice-draft took 26.6 s once (run 2701-a) without any delay added, close to the old 15 s cut-off doubling; the 45 s budget covered it.

## Not run
- QA-DEF-2702 backlog of old blobs (Q27 academy) and the hourly retention sweep: need SQL; NOT RUN.
- Approve path for the audio file: not needed, the draft step already removed the file.
- Exact deployed SHA from Vercel: not read (bundle content used instead).

## Fictional data left (founder decision: keep)
- Account qa-q32-r1406-coach@example.test: academy "Fictional Clay Studio Q32 r1406", batch Clay Juniors, students Ria Sen, Aarav Test, Kiara Test (guardian emails qa-q32-r1406-g-*@example.test). Password lost by design.
- Account qa-q32-r1406b-coach@example.test: academy "Fictional Clay Studio Q32 r1406b" (4cc9d32d-53a7-4010-8fcd-f05f72aa62fa), batch Clay Juniors (8ddeebe1), same 3 students (guardian emails qa-q32-r1406b-g-*@example.test); 8 voice notes (9 if the fast-close create_voice_note call completed; its answer was not seen); 6 open voice drafts (892c41fd, a3a122b2, 795b4fea, 7cb7c2b9, 9ba3941e, beb5ef8c's draft); audio files 7ff5a756.audio and 54c9509d.audio in bucket voice-notes; possibly one note row with no audio (fast close, not verified). Nothing approved or sent to parents.
