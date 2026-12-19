# Q25 run log (Q18 lane B3: coach progress, reports, menu)
- Session: `Claude QA | Q25 | Coach progress, reports, menu`, helper of Q18. Branch `qa/q18-lane-b3`, parent `ccr-864109a0-wy4gpp` (Q18 integration, PR into MM/development), starting SHA `902c58ef`. Purpose: test the 490 owner=Q25 rows of LANE_ROWS.csv.
- Target: commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app (dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa), backend parentplus-dev. Product code on this branch equals the target (no src/app/supabase diff, `git diff 605aba0f HEAD -- src app supabase` empty).
- Browser: Playwright headless Chrome `/usr/bin/google-chrome --no-sandbox`, scripts in `scripts/` (real backend, no fixture transport).

## Timeline (UTC)
- 03:58 clone, read brief. 04:00 vitest (61 evidence files) started in background: unit 474/474, component 142/142 passed (`vitest/*.json`).
- 04:06 owner `qa-q25-0406-owner@example.test` signed up through the app, workspace "Q25 Fictional Clay Studio".
- 04:08 every menu entry opened at 390x844 (`menu-owner-390.log`).
- 04:13 quick start class "Q25 Clay Saturday" (Ria Test, Aarav Test, Kiara Test). S-45 export and closure journeys.
- 04:20-04:30 S-43 problem report, S-44 urgent case (failure branch via route fixture: the real alert succeeded, so the RPC result was rewritten to alert=failed after the real save), cleanup closed all three cases.
- 04:30 assistant `qa-q25-0406-assistant@example.test` signed up through the app; owner granted it batch "Q25 Clay Saturday" for 90 days (negatives: no batch, unknown email, invalid email, 0 and 100000 days all refused with a message).
- Usage-limit pause, resumed ~09:40 on Q18's message.
- Security note: the first commit (d5eec01b, pushed) contained the fictional run password inside `scripts/lib.mjs` and `scripts/signup.mjs`. Moved to env var `Q25_PW` in 648551d8; the owner password was changed through the app (Settings > Change password) to a value kept only in the sandbox; the assistant account (same old password) has no access left after the owner removed it. History not rewritten (no force-push).
- 09:45-10:20 S-40 assistant journey (first-time save once, second save not offered, removal ends access), S-28 skills/home ideas, S-27 thin card + withdrawal after attendance correction, S-37 check-in (second class today 09:00 IST, Aarav absent twice), menu re-check at 1280x800, assistant removed.
- 10:25 `e2e/qa-hosted/q25-menu-v4-views.spec.ts` on the preview: 5/5 as expected (2 pass, 3 QA-DEF-902 expected failures).

## Screens reviewed (REMARKS.csv, 6 categories each)
Menu root; Menu > Child cards / My Teaching Path / Packs (wrong destinations); Settings (password, export, closure); Support and safety; urgent case; Staff and roles + assistant home; Student page monthly card; Today check-in; Today quick start. Also opened (no separate remark block): Families, Workshops, My Class Page, My Week, Reports, Messages, Updates/Post, Trials, Batches, Profile, Listing, Activity/Journeys/Waitlist (Not built yet), Schedule, class attendance.

## Timings, console, network
Menu row open about 2.6 s (2.5 s settle); Staff page "Loading…" about 4 s; urgent case save about 2 s; closure request 1 s. No console errors in any journey except one expected 400 on `grant_assistant` (unknown email). Aborted requests: support_cases twice on one Support open (QA-DEF-2505); sign-in token request aborted 3 times when the form was filled immediately after page load (script timing; fixed with a 2.5 s wait, not filed).

## Not run (grouped)
- S-32 follow-up with balance: needs a batch fee, invoice and partial receipt; did not fit the time box (browserless followups tests passed).
- Hosted Playwright specs in prior_evidence (e2e/teaching-path, attendance-patterns, monthly-report, web-push, safety-notes, child-progress-timeline, coach-v3-menu): not run in this lane; rows NOT RUN.
- Generic Q7 rows (concurrency, large data, slow network, regression across features): no feature-specific journey within the time box.
- S-45 unverified owner: unreachable while sign-up auto-confirms (DEBT-21).

## Leftover fictional data (parentplus-dev)
- Accounts: `qa-q25-0406-owner@example.test` (academy "Q25 Fictional Clay Studio", id 80e796ab-bfc8-49f0-a78f-ad1ae72e437b), `qa-q25-0406-assistant@example.test` (no academy; assistant grant removed). App offers no account deletion (closure request only; requested and cancelled).
- Students Ria Test, Aarav Test, Kiara Test; batch "Q25 Clay Saturday"; classes 6 Dec 07:00 and 09:00 IST with attendance (one correction); support cases SC-8A7B85, SC-8F5F73 and one "other" case (all closed); owner_notices for the two urgent cases. Cleanup needs `qa-hosted-write-journeys.yml` or the QA secret key.
- npm run check at final tree: EXIT 0 (unit 289 files 2954 passed + 2 expected fail; component 108 files 790 passed; check:docs 0 problems; v4-register ok).
