# Q50 fix retest 3 (QA orchestrator Q18)
Branch qa/q18-retest-3, parent ccr-864109a0-wy4gpp, starting SHA 80d6bec1. Target: MM/development b380c026, preview dpl_5z1wSYT36QDST5pqQftwXGqA5vVN (https://parent-plus-varcel-12ae7y56n-appsworld2027.vercel.app), backend parentplus-dev (zcgcnycnanqkbdlwojln). Run 6 Dec 2026, about 18:55 to 19:25 UTC.

Method: Playwright with system Chrome (scripts/driver.mjs signs up one fictional coach with an in-memory password, runs each module in a fresh signed-in browser). Setup: academy, batch Clay Juniors, students Ria Sen, Aarav Test, Kiara Test, two classes today. Voice is fake-transcribed (fixed two-sentence text). Server checks used read-only SQL only (SELECT).
Account: qa-q50-r2101-coach@example.test (guardian emails qa-q50-r2101-g-*@example.test were typed as guardian contacts; no guardian sign-ups).

Server facts (SQL, 19:09 to 19:20Z): storage.objects in voice buckets 0; voice_notes with audio kept 0 of 22; voice_object_deletions 4 rows; last sweeps (net._http_response): 17:17 failed 26, 18:31 deleted 6 failed 1, 19:17 failed 4 (deleted 0).
Pins: no test.fail in e2e/qa-hosted or qa/hosted mentions these defect IDs (only QA-DEF-2205, not in scope).
Not run: 2210 create-invoices path and Parent parts; 2408 and 2407 blocked (see results.csv).
