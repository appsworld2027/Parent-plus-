# Q26 run log (lane Q18-A2) - Coach classes and attendance

- Agent: Claude QA | Q26 (helper of Q18)
- Branch: qa/q18-lane-a2; parent ccr-864109a0-wy4gpp (Q18 integration branch, PR into MM/development); starting SHA 902c58ef
- Purpose: run owner=Q26 rows (411) of testing/archive/2026-12-06/Q18-orchestrator/LANE_ROWS.csv against target 605aba0f8dd605a63aef99edbc566c8ca751b9f1
- Preview: https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app (dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa); backend parentplus-dev
- Intended destination: merge into ccr-864109a0-wy4gpp by Q18

## Progress
- Started; folder created (liveness push).
- Account qa-q26-r1-coach@example.test (academy QA-q26r1-Academy, batch "Clay Saturday Q26", children Aarav/Kiara/Ria Test) created via the app.
- Browserless: vitest unit+db 343/343 pass (vitest-unit-db.json), component 75/75 pass (vitest-component.json), at 605aba0f-equivalent tree (branch base 902c58ef holds same product code).
- S-17 hosted: none pre-marked; partial save refused "Not marked: Kiara Test, Ria Test." (no RPC); double-click save = 1 RPC; second save same marks refused client-side; correction reason 2 chars refused, valid reason saved once on double-click; history lists original + correction.
- S-19 hosted: offline save -> exact message within 1 s, 0 requests; reconnect -> "You are back online. Review your unsent attendance, then save.", 0 silent sends in 5 s.
- Two devices (J5): device B saved all absent; device A's older present draft refused ("Attendance was not confirmed... Reopen saved attendance before retrying"), server kept B's marks. J4 run inconclusive (B's save toast not observed).
- Environment: shared 4-CPU sandbox under load from other lanes; several sign-ins hit ERR_ABORTED on academies/REST GETs and showed the "Let's reconnect" screen (good fail-closed behaviour); retried.
- S-15 hosted PASS (6 dates, 2 named skips, preview writes nothing, rule change hides list, double-click create = 6 requests, retry = nothing new, month end, weeks 0/53/-1/2.5 refused; max 12 weeks).
- S-16: clash shown both ways; cancelled class excluded; wording defect QA-DEF-2604. QA-DEF-201/506 fixed.
- S-33 PASS; S-34 FAIL (restore auto-notifies, QA-DEF-2602); S-39 FAIL legs (QA-DEF-2603); S-35 NOT RUN (eligibility not creatable: enrolment starts on add day; needs parent).
- S-18 / S-19 / S-38 rows belong to other lanes (Q24/Q27/Q21): observations only - one-minute class excludes absent and excused children; offline save exact message.

## Screens reviewed (REMARKS.csv, 6 categories each)
Coach Schedule list; Add a class form; Class attendance; Correct a mark + history; Repeating schedule; Holidays; Cancel dialog + cancelled class; I cannot teach today; Messages and announcements; Batch page (make-up, announce, venue); Post tab; Today (My week, quick start). Sizes 390x844 and 1280x800 (no horizontal overflow).

## Timings and failures
- Sign-in to workspace 2.9-4.5 s normal; under shared-sandbox load (other lanes + PGlite vitest) 5 sign-ins hit ERR_ABORTED on academies/REST GETs -> "Let's reconnect" screen with reference and Retry (fail-closed, good). Treated as environment, retried.
- Stale two-device save: refusal visible after up to 40 s ("Please wait..." meanwhile). Repeat create of 6 classes about 8 s.
- Console errors: only HTTP status lines for the expected 400 (cancel with attendance) and 409 (duplicate announcement / restore notice).
- Fixture transport: none; all journeys on the real backend. Interface preview used only for the read-only pinned spec.
- J4 run inconclusive (device B save toast not observed before device A saved); replaced by the clean J5 run.

## Permissions
Public sign-up on the preview (DEBT-21, no email confirmation). No service key in this sandbox; no SQL on parentplus-dev; no product code touched.

## Leftover fictional data (parentplus-dev)
- Auth user qa-q26-r1-coach@example.test (password not recorded here), academy "QA-q26r1-Academy" (id 7960600c-89b3-4572-b33a-081415455e25), owner id f56a14b7-edf2-49e9-a6a1-a1914534dfbe.
- Batch "Clay Saturday Q26" (7eb7bbf1-d987-45fe-8f53-72533b4eb367); students Aarav Test, Kiara Test, Ria Test.
- Classes: 2026-11-28 10:00; 2026-12-06 16:00, 18:00 (instructor Kabir Test, Studio 1), 20:00 (cancelled, Coach unavailable); 2026-12-19, 2027-01-02, 01-09, 01-16, 01-23, 01-30, 02-06 17:00; 2026-12-30 10:00; 2026-12-31 20:00 and 23:30; attendance and one correction on several.
- Holiday 2026-12-26 "Q26 own holiday"; private lesson 2026-12-06 16:30 "Fictional home visit"; announcement "Bring an apron on Saturday. Q26 test notice."; class notices.
- Not deleted: the app has no academy/account delete; remove with qa_cleanup via qa-hosted-write-journeys.yml (service key).
- npm run check: exit 0 (      Tests  2954 passed | 2 expected fail (2956)       Tests  790 passed (790) )
