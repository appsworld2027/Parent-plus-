# Q25 run log (Q18 lane B3: coach progress, reports, menu)
- Session: `Claude QA | Q25 | Coach progress, reports, menu`, helper of Q18. Branch `qa/q18-lane-b3`, parent `ccr-864109a0-wy4gpp` (Q18 integration, PR into MM/development), starting SHA `902c58ef`. Purpose: test the 490 owner=Q25 rows of LANE_ROWS.csv.
- Target: commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app (dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa), backend parentplus-dev. Product code on this branch equals the target (no src/app/supabase diff, `git diff 605aba0f HEAD -- src app supabase` empty).
- Browser: Playwright headless Chrome `/usr/bin/google-chrome --no-sandbox`, scripts in `scripts/` (real backend, no fixture transport).

## Timeline (UTC)
- 03:58 clone, read brief. 04:00 vitest (61 evidence files) started in background: unit 474/474, component 142/142 passed (`vitest/*.json`).
- 04:06 owner `qa-q25-0406-owner@example.test` signed up through the app, workspace "Q25 Fictional Clay Studio".
- 04:08 every menu entry opened at 390x844 (`menu-owner-390.log`).
- 04:13 quick start class "Q25 Clay Saturday" (Ria Test, Aarav Test, Kiara Test). S-45 export and closure journeys.
