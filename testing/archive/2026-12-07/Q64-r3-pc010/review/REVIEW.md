# Q64-review: lane Q64 (pc010), QA round 3

Target: Vercel Preview dpl_7Z7rVwgEW6649yxNvTY7F5tZmqgq (MM dc78451c), shared Verified coach (shows Verified), fictional data written with names starting "q64rev".

Verdict: PASS. The lane list has one row (trial-requests-X-001, P0), so the "at least 12 rows" re-execution target could not be met; the one row was fully re-executed.

| Check | Result |
|---|---|
| 1 Completeness/format | 1 row, 1 result line, PASS, 6 screenshots with test_id prefix. 0 problems. |
| 2 Evidence | 9 lane screenshots opened (lane has 14 files, 0 defects) plus 3 of mine. All match the claims. Minor: visitor-sent-A.png shows an unexplained "could not be sent" from an earlier attempt. |
| 3 Re-execution | Own run: visitor sent one batch-form request and one no-batch request (page RPC). Coach Trials inbox: no-batch request offers Add to a batch; picker; after move the notice and "Moved to Trial requests" show and the Add action is gone; batch-form request offers existing Move and it works; batch card lists both as New request. All confirmed (shots R01-R05). Hand-off after Call/Reply not checkable headless. |
| 4 Defects | None filed. |
| 5 Scope/secrets | Only the lane folder touched; secret grep empty. |

Script: review/scripts/rx_batchcard.mjs (batch card step; the request-creation step ran from a one-off script not kept).
