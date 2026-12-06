# Q26 run log (lane Q18-A2) - Coach classes and attendance

- Agent: Claude QA | Q26 (helper of Q18)
- Branch: qa/q18-lane-a2; parent ccr-864109a0-wy4gpp (Q18 integration branch, PR into MM/development); starting SHA 902c58ef
- Purpose: run owner=Q26 rows (411) of testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv against target 605aba0f8dd605a63aef99edbc566c8ca751b9f1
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
