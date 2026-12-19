# Q16 Parent app run log (6 Dec 2026)

- **Lane:** `Claude QA | Q16 | Parent app` (QA chain). Branch `qa/run-20261206-parent`, parent `MM/development` @ 4ad87d4e.
- **Target:** preview READY `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D`, githubCommitSha `4ad87d4e8995c72cd610d97208bcf52c0425ecf9` (Vercel API `get_deployment`), https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app (HTTP 200 in 0.37 s by curl before the run). Backend parentplus-dev (`zcgcnycnanqkbdlwojln`, matches `config/public-client.json`).
- **Method:** Node Playwright scripts in `scripts/` (`chromium.launch` with `/usr/bin/google-chrome --no-sandbox`) driving the real preview and real DEV backend; no fixture transport except the rerun of the Q10 neighbour spec (fixture by design). Viewports 390x844 and 1280x800, plus 320x568, 768x1024, 1440x900, 844x390 for layout. axe-core injected from `node_modules/axe-core`. Read-only SQL on DEV for row checks. Password and invitation codes were kept in `/tmp` only and are not in this folder; screenshots mask the code.
- **Run id:** `q169ag99`. Fictional accounts created through the app's own sign-up (no e-mail confirmation in DEV per DEBT-21): coach `qa-coach-q169ag99@example.test`, parent A `qa-parent-q169ag99a@example.test`, parent B `qa-parent-q169ag99b@example.test`.

## Journey order (scripts)
| Script | What it did |
|---|---|
| p1-coach | Coach sign-up → academy `QA-q169ag99-Academy` (INR, IST) → batch `QA q169ag99 Art` (₹2,500) → student `Fictional Aarav q169ag99`, guardian email = parent A |
| p2-parentA, p2b, p2c, p2d | Parent A sign-up validation, family `Fictional Sharma Family q169ag99`, children (`Fictional Anaya`, probe name), moments, reminder, plan, offline retry, sign-out/back, persistence. First p2 run hit a harness bug (clicked behind an open sheet); those steps were rerun in p2b and the harness screenshots renamed `Q16-HARNESS--*` (not evidence) |
| p3-link | Invitation, altered/garbage/reused codes, claim, parent B sign-up and claim attempt, coach approval (triple tap), connected views |
| p4a, p4b | Coach class today 09:45 IST; coach Post → one child → review and share |
| p5, p6 | Feedback view, isolation (UI + REST with each user's own session token), reactions, signals, messages, badge, notifications, media choices, 1280x800 screens and axe |
| p7, p8 | Coach sees signal, reaction counts and message; coach invoice; parent fee check; disconnect via Families and parent revoke check |
| p9 | Aurora prototype screenshots for parity (`Q16-AURORA--*`) |
| p10, p11 | Auth screens at both sizes, axe, keyboard-only |
| p12 | Re-invite, re-approve, second feedback, timeline, badge mark-read, signal change/undo, reaction double tap |
| p13, p14 | Layout at 5 sizes; QA-DEF-502 with real mouse wheel |
| Q10 spec | `npx playwright test -c qa/hosted/playwright.config.ts e2e/qa-hosted/parent-app.spec.ts` with `PLAYWRIGHT_BASE_URL` = this preview: 13 passed (11 behaviours + 2 pinned defects failing as expected), `logs/q10-regression-spec.txt` |

## Timings (headless Chrome, cloud sandbox)
- /parent ready 0.7-1.5 s at 390 and 1280; /parent/signup 0.7-1.5 s.
- Sign-up to family setup 1.4 s; parent sign-in to Home 3.6 s; coach update visible as soon as Home rendered.
- Saves (child, moment, reminder, plan, message, reaction, signal) 1-3 s each.
- JS: one bundle `index-0b32a339….js` 1,771,553 bytes raw / 482,747 bytes brotli (QA-DEF-1101).

## Console and network
- Every page logs one GoTrue warning ("lock option is deprecated"); no other console errors on the happy paths.
- Expected 4xx from negative tests only: `400 POST /rest/v1/rpc/preview_parent_link` (altered/foreign/reused code), `401` on signed-out REST probes (body hint names the table: remark logged), `403 POST /rest/v1/family_moments` (parent B writing into family A: RLS 42501), `404 GET /rest/v1/invoices` (no such table for parents).
- Offline test: `FAILED POST /rest/v1/family_moments net::ERR_INTERNET_DISCONNECTED`, then one successful retry.

## Isolation probes (REST with each user's own session)
- Parent B: parent_families 1 row (own), family_children 1 (own), family_moments/todos/events, parent_feedback_feed, parent_feedback_handoffs, parent_coach_links, parent_connection_requests, family_messages, students, academies, observations all 0 rows; A's child by id 0 rows; insert into A's family 403.
- Coach: parent_families, family_children, family_moments, family_todos, family_events, parent_feedback_feed 0 rows.
- Parent A control: parent_families 1, family_children 3, family_moments 3, family_todos 1, family_events 1, parent_feedback_feed 1.

## DEV SQL checks (read-only)
- After triple-tap approval: academy `8242f8df-3617-4f9b-a22e-5463b36956ed` has 1 parent_coach_links row (active) and 1 parent_connection_requests row (approved).
- parent_families: A `e8de9544-8cf6-4d90-bede-a60d4684736f` children 2 (later 3), moments 3, todos 1, events 1; B `31db97c0-3624-4c78-8f8d-e444436ebb3d` children 1, nothing else. No duplicates from double tap or offline retry.
- auth.users stores parent A's email trimmed.
- After signal change and double Undo: 0 parent_signals rows for the academy. After disconnect + reconnect: 2 link rows, 2 feedback handoffs.

## Cleanup: NOT completed (leftover fictional data)
`qa_cleanup_parent_plus_run` refused from the SQL connector ("QA cleanup requires the DEV service role"); a role switch to run it was denied by the session's permission guard, so nothing was deleted (same limit as QA-DEF-904). Leftovers, all fictional and run-scoped:
- Auth users: `qa-coach-q169ag99@example.test` (c902b2d6-696c-4a50-b7c4-716aeeeede71), `qa-parent-q169ag99a@example.test` (81bb0ae7-b796-4a5c-9347-aa980f0136d7), `qa-parent-q169ag99b@example.test` (0a11e9d3-12f3-440c-8c83-33fc87500b96).
- Academy `8242f8df-3617-4f9b-a22e-5463b36956ed` (QA-q169ag99-Academy): one batch, one student, one class today, one ₹2,500 invoice, two observations/handoffs, two parent links (one disconnected), one parent message, two reactions.
- Families `e8de9544-8cf6-4d90-bede-a60d4684736f` (3 children incl. probe name, 3 moments, 1 to-do, 1 plan) and `31db97c0-3624-4c78-8f8d-e444436ebb3d` (1 child).
- Next run with the service key (hosted workflow `cleanup`): call `qa_cleanup_parent_plus_run(academy, familyA, coach, parentA, null)` and then for family B / parent B.
