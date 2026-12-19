# Q8 Lane B — Coach Plus V1-V4 hosted run (5 Dec 2026)

- Target: `MM/development` @ 48a0139b7a8feecab9eb4098151fddac67073c60; Vercel READY `dpl_A7cJbLRWfQpWQeyVY3eaP6VBQxp5` (githubCommitSha verified via Vercel connector), https://parent-plus-varcel-q40h15zo4-appsworld2027.vercel.app
- Browser: Playwright headless Chrome (`/usr/bin/google-chrome`), cloud session.
- Transport: real preview bundle for all; **fixture backend** (e2e/support/backend.ts) for signed-in journeys (no QA auth secret in this session, so no real signed-in account could be provisioned); **real parentplus-dev auth** for `Q8-V1-L*` (read-only, fictional non-existent example.test email, nothing created, nothing to clean up).

| Suite | Result | Time |
|---|---|---|
| testing/v4/e2e S-01, S-02, S-16..S-21, S-23..S-26 (`run.txt`, `summary.txt`) | 69/69 as expected (known-red blocked tests red by assertion: S-01 → P28, S-16 B5-B8 → P42) | 63 s |
| e2e/qa-hosted/coach-v1-v4*.spec.ts (`run-hosted.txt`) | 9/9 passed; 13 screenshots | 13 s |

Real backend timings: sign-in screen visible in < 1 s; wrong credentials → `/auth/v1/token` 400, plain message with reference, no raw error; empty submit → 0 auth requests; no page errors.

Pack statuses (testing/test-pack/scenarios.csv, rows traced in S_TRACE.csv): S-02, S-17..S-21, S-23..S-26 PASS; S-01, S-16 BLOCKED (product gaps already owned by P28/P42). Rows for V1-V4 features not traced to these S-ids stay NOT RUN.

No new defects (QA-DEF-8xx: none). Remark (Usability and flow, Low/Small): failed sign-in shows the same message twice (banner + inline) and "Show password" is a full-width button; evidence `screenshots/Q8-V1-L02--02-error.png`.

Not run: real signed-in write journeys on parentplus-dev (need `qa-hosted-write-journeys.yml` with its secret and a hosted-write request); device/a11y lanes (Q11).
