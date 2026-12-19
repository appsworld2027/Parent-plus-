# Q64 pc010 run log (QA round 3, retest wave 4b)

Start: 2026-12-07 16:27 UTC (date -u). Target https://parent-plus-varcel-9wmeoqmrs-appsworld2027.vercel.app (dpl_7Z7rVwgEW6649yxNvTY7F5tZmqgq, MM dc78451c).
Target check: HTTP 200, page title "Coach Plus", app loads to the sign-in/start screen (screenshots/RUN--00-signin.png). Load average at start 0.62 (no performance rows).

Accounts created: none. Used the given shared Verified coach (qa-r3-shared-coach@example.test); the shared page (Fictional Coach R3 Shared, Clay modelling, batch "q59 Trials Batch") served and the coach was the page owner. Visitor side needs no account. Two coach sign-ins in total plus three more later (5 in about 20 min, no 429).

Scripts (scripts/): lib.mjs (helpers, BASE pinned to the target), tl.mjs (batch helpers copied from Q59), a.mjs (target and visitor page check), b.mjs (visitor sends: two via the batch form "q64 Visitor Ria Test" 9000064001 and "q64 Seen Kiara Test" 9000064002; one without a batch "q64 Legacy Aarav Test" 9000064003 via the page's own submit_visitor_request RPC with the anon key the page uses), c.mjs (coach inbox listing), d.mjs/e.mjs (add-to-batch action, regression: Call, WhatsApp, Mark seen), g.mjs (move Ria, batch card check), f.mjs (exploration; failed on a missing helper, no result used).

Result: trial-requests-X-001 = PASS (counts: PASS 1, FAIL 0, BLOCKED 0, NOT APPLICABLE 0, NOT RUN 0). QA-PC-010: PASS.

Key observations: see results.csv actual_result. The shared page has a batch, so its form only creates batch requests; the new "Add ... to a batch as a trial request" action appears only for requests without a batch, which I created with the page's legacy RPC. The existing "Move ... to Trial requests" button covers batch requests.

Not covered: the tel: and WhatsApp hand-off after Call/Reply (headless Chrome shows no navigation); read-only SQL was not used (UI evidence only). No route faults were used. No defects filed.
Data written (fictional, left in place): three q64 visitor requests, two now moved into trial requests of "q59 Trials Batch" (Ria, Aarav) as New request, Kiara marked seen.
