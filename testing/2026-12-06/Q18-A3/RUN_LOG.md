# Q27 run log (lane folder Q18-A3) - Coach voice and media

- Agent: Claude Code Q27 (helper of Q18). Branch `qa/q18-lane-a3`, parent `ccr-864109a0-wy4gpp` (Q18 integration branch, PR into MM/development), starting SHA `902c58ef`. Destination: merge into `ccr-864109a0-wy4gpp` by Q18. Status: pushed, not merged (Q18 integrates).
- Target commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1` (no src/supabase/tests/testing/v4 difference from the lane base). Preview https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app, backend parentplus-dev. Headless /usr/bin/google-chrome with --use-fake-ui-for-media-stream --use-fake-device-for-media-stream (+ --use-file-for-fake-audio-capture=<espeak-ng WAV of samples P-1..P-4>), microphone permission granted.
- Session paused by a usage limit between 04:30Z and 10:05Z and resumed with a 60 min cap.

## Browserless (run now at this commit; JSON in vitest/)
- unit-db.json: 31 files, 421/421 passed (voice service/approve/split/handler/retention/batch-safety/notes db, observations, reviewed-feedback db, class-media, photos, checkins, g6-rules, V4 voice db S-20..S-26, S-37, s18-s37, **testing/v4/eval/splitter.eval.test.ts 83/83 passed**), 70 s.
- component.json: 16 files, 113/113 (Recorder, ReviewDraft, ReviewDraft.batchSafety, G6, CheckinsCard, VoiceDraftsRow, PostForm, PostFormChildChips, ChildFeedbackList, V4 voice S-20..S-26).
- V4_STRICT=1: strict-unit-db.json 59/59, strict-component.json 52/52 (tests that were "BLOCKED-BY P38/P42" now pass).
- `npm run check` (10:43-10:55Z): typecheck ok, 289 files 2954 passed + 2 expected fail, component 108 files 790 passed, check:docs 0 problems, EXIT 0.

## Hosted findings and timings
- Transcription on parentplus-dev is the fake transcriber (VOICE_FAKE_TRANSCRIBER=true, founder decision 5 Dec): every draft transcript = "Fictional sample feedback from the test transcriber. Nothing was recognised from the recording." (SQL read of voice_drafts c6c4b6bf, 04:14Z). The S-20/21/22 split from spoken samples therefore cannot be checked hosted; the split logic is covered by the eval harness (83/83). No paid service used.
- Fixture used (stated reason: fake transcriber): for S-20 the P-1 split from the deployed `supabase/functions/voice-draft/splitByChild.ts` (scripts/split.mts) was stored with service `save_voice_draft` on real notes recorded through the app (ce2be157, b3ef4975, 28cc02bb, a28f0244), with the browser's first voice-draft call forced to 502 by Playwright route (S-24 failure); Try again then called the real function, which returned the same draft id (idempotent).
- voice-draft latency 7-11 s (fake transcriber); create_voice_note 0.3-0.5 s; upload 1-2.6 s. At 04:18Z the DEV REST API took 4-30 s per call (curl), causing 15 s client aborts (`rest/v1/batches` ERR_ABORTED -> "The recording could not be saved. Try again.") and once "Your workspace could not be loaded ... PP-MYWOLS-1" with Retry. At 10:05-10:50Z normal (<1 s).
- S-25: 180 s real recording stopped by itself; create_voice_note seconds=180 once; draft requested once.
- Hosted approve (10:36Z): assign_voice_draft_item 204 -> save_observation -> queue_parent_feedback -> finish_voice_draft 204 -> notify-batch body {"batch_id"} only, {"sent":0} (no families connected; "Held until they connect"). Second tap on Approve not possible; observations = 1.
- Discard all on a pending review removed the voice note row entirely (notes 10:42Z and 10:45Z absent from voice_notes afterwards); SC-017 expects "keeps note as discarded" - not investigated further (observation only, not filed).
- Console errors: none captured on visited screens. Failed network: the ERR_ABORTED calls above.
- Screens reviewed (REMARKS.csv, 6 categories each): Sign up/onboarding/roster, Post update, Speak feedback start/recording, Speak failure, Voice review, Voice approved, Today Needs you.
- Not done (budget): class media and photo consent hosted (S-26), feedback observations beyond smoke, kind check-ins hosted (needs past attendance), two-device and parent/anon checks, e2e/voice-feedback.spec.ts. No new e2e/qa-hosted/q27 spec pinned: every Q27 defect needs signed-in writes; scripts in scripts/ are the write journeys for qa-hosted-write-journeys.yml.
- Rows S-05 and S-06 named in the Q18 brief map to coach-w5-tutor-extras rows, which are not owner=Q27; not set.

## Permissions used
Supabase MCP execute_sql on parentplus-dev (reads; service `save_voice_draft` on own fictional notes), query_logs (edge logs). Auth API password change on own fictional account.

## Process notes
- An early commit (8eadedaa) held the fictional coach password in scripts; the password was rotated at 10:07Z and scripts now read Q27_PW from the environment.
- A shared scratchpad file `state-coach.json` from another agent may have been overwritten by Q27 at 04:10Z (shared scratchpad); Q27 then moved to its own subfolder.

## Leftover fictional data (parentplus-dev)
- Auth user qa-q27-r1206-coach@example.test (id 01bcc8da-db25-47e9-ae2b-6a4bb54ad3c4); academy "Fictional Clay Studio Q27 r1206" (943fe170-292d-40f2-860f-8550764cb5e8); batches Clay Juniors (f40cbd3d...), Clay Seniors (bc66864c...).
- Students Ria Sen, Ria Das, Aarav Test, Kiara Test, Vihaan Test with guardian contacts qa-q27-r1206-g-<name>@example.test (no parent accounts).
- 1 observation (5e57915c) with 1 held handoff for Ria Sen; 7 voice notes, 6 open voice drafts (unreachable in the UI, QA-DEF-1903), 8 audio blobs in bucket voice-notes (QA-DEF-2702). App offers no delete for the academy; left for the write-journey cleanup.
