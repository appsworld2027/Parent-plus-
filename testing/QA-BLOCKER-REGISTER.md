# QA blocker register — 3 December 2026

Accountability standard: every blocker has one owner: ChatGPT / AI Tool or Human / Founder. AI specialist roles are internal delivery roles, not human dependencies. ChatGPT / AI Tool owns technical execution, verification, and escalation; Human / Founder owns only genuinely manual permissions, credentials, and business approvals. QA-02 is conditional: AI must exhaust authorized access options before requesting founder intervention.
Baseline: run 46961301547, 2,358 scenarios; 10 PASS, 1,815 BLOCKED, 533 NOT RUN; 16 browser tests, 57 screenshots. No launch sign-off.

| ID | Priority | Accountable owner | AI delivery role | Blocker / closure evidence |
| --- | --- | --- | --- | --- |
| QA-01 | P0 | ChatGPT / AI Tool | Database Expert | Verified fictional owner, second coach, parent and supported staff; successful real sign-in per role |
| QA-02 | P0 | Human / Founder (conditional) | Integration Expert | Secure dev-only Auth provisioning; credential absent from reports; founder only if platform requires manual access |
| QA-03 | P0 | ChatGPT / AI Tool | Database Expert | Run-owned academy, family, classes, batch, enrolment and other fixture IDs; dependency order and cleanup proof |
| QA-04 | P0 | ChatGPT / AI Tool | Tester/QA | Authenticated hosted journeys with scenario/data IDs and screenshots |
| QA-05 | P0 | ChatGPT / AI Tool | Integration Expert | QA runs on each successful eligible Vercel preview deployment; observed real event, run and artifact |
| QA-06 | P0 | ChatGPT / AI Tool | Integration Expert | Exact deployment URL/SHA and dev config checked; no fixed historical metadata |
| QA-07 | P0 | ChatGPT / AI Tool | Integration Expert | Disposable email verification, recovery and invitation link flow with evidence |
| QA-08 | P0 | ChatGPT / AI Tool | Tester/QA | Coverage reconciliation across all 2,358 rows, with executable or manual mapping and honest status |
| QA-09 | P0 | ChatGPT / AI Tool | Database Expert | Role and cross-academy isolation proof in disposable database; no unauthorized writes |
| QA-10 | P1 | ChatGPT / AI Tool | Integration Expert | Simulated payments, WhatsApp, notification integrations; no real sends or payments |
| QA-11 | P1 | ChatGPT / AI Tool | Coder | Retry, failure, concurrency behavior implemented and independently tested by QA |
| QA-12 | P1 | ChatGPT / AI Tool | Tester/QA | Firefox, WebKit, device and accessibility coverage; report unavailable devices separately |
| QA-13 | P2 | ChatGPT / AI Tool | Tester/QA | Interactive Chrome allowance exhausted in baseline; routine headless runner replaces dependency, manual checks separate |
| QA-14 | P1 | ChatGPT / AI Tool | Database Expert | Disposable large-data and performance fixtures, QA results |
| QA-15 | P1 | ChatGPT / AI Tool | Tester/QA | Dated Excel copies with test/data IDs, screenshots and defects; current report is HTML/CSV only |

## Continuous testing decision
Existing pre-merge CI checks remain. Successful preview deployment events trigger hosted headless public-entry checks against the event URL and SHA. Production deployments are excluded until explicitly authorized; no deployment is initiated by QA. Reports are GitHub Actions artifacts rather than automatically committed to application branches (prevents deploy loops); dated repository snapshots can be published separately. Authenticated and full coverage remain follow-up work. Verify deployment event delivery and preview accessibility before claiming active end-to-end automation.

## Integration register
PR #126, branch qa/headless-hosted-2026-12-03 → MM/development, initial parent e6a3574511dd9607642f0d8eb30e862bf77e96cd. Scope QA runner, evidence and blocker register only. No production promotion. Current integration and CI status in PR.
