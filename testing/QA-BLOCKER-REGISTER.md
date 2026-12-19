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


## Latest evidence update — 3 Dec 2026

| Blocker | Current verified state | Remaining closure evidence |
| --- | --- | --- |
| QA-01 | PARTIAL — real hosted Coach and Parent password sign-in, fresh onboarding and run-owned Auth cleanup passed in run 47026739678. | Second Coach and supported Staff/Assistant identity and journeys. |
| QA-02 | CLOSED for secure DEV Auth provisioning/sign-in proof — run 47026183623 and follow-up run 47026739678. Credentials were not placed in reports. | Keep the DEV-only secret boundary and cleanup verification in future runs; actual email delivery is not proven. |
| QA-03 | PARTIAL — `parentplus-dev` is ACTIVE_HEALTHY; `qa_cleanup_parent_plus_run` is installed and service_role-only; no QA-prefixed academy/family/student/batch fixtures currently exist. | Create unique run-owned relational fixtures and verify each fixture ID and cleanup after dependent cases. |
| QA-04 | PARTIAL — public-entry UI automation exists; authenticated Coach/Parent full journeys are not yet demonstrated. | Authenticated multi-role journeys with scenario/data IDs, screenshots and backend persistence evidence. |
| QA-05 | IN PROGRESS — PR-triggered hosted job was incorrectly waiting for a Vercel deployment of the QA tooling branch. Workflow now skips PR events and restricts push execution to deployable development commits. | Include the QA branch for pre-merge preview validation; observe a fresh matching preview and successful hosted run. |
| QA-06 | BLOCKED — latest inspected preview SHA `c03beb8583ee36f62bdb06ebfa57b31ac2fd02d3` is 134 commits behind current `MM/development` tip `b8108803d0847a95c293b63f1a0f0d99f76c4cea`. | Fresh preview with exact current commit SHA and confirmed parentplus-dev config. |
| QA-07 | OPEN — secure Auth provisioning is proven, but email verification, recovery and invitation-link journeys are not. | Disposable mailbox or approved test-mail flow and evidence for each journey. |
| QA-08 | OPEN — canonical test pack has 2,358 scenarios and 2,750 test-data rows. Prior public-entry run 46961301547 reported 10 PASS, 1,815 BLOCKED, 533 NOT RUN. | Reconcile all scenarios to executable/manual tests and produce evidence-backed results; no blanket suite PASS. |
| QA-09 | OPEN — no current cross-academy/role isolation proof from the full live app journey. | Prove read/write denial and correct access for separate fictional Coach, Parent and Staff roles. |
| QA-10 / QA-11 / QA-12 / QA-14 | OPEN — simulated integrations, retry/recovery, cross-browser and disposable performance evidence remain incomplete. | Execute within approved simulation/local/disposable constraints and record exact evidence. |
| QA-13 | PARTIAL — headless Chromium runner exists; interactive Chrome is not a prerequisite for the automated hosted suite. | Record any manual-only checks separately; do not claim interactive Chrome control from read-only browser access. |
| QA-15 | PARTIAL — HTML/CSV report generation and an XLSX builder exist. | Verify a complete dated XLSX is generated and downloadable with scenario IDs, evidence links, screenshots and defects. |

### Environment and data safety confirmation

- Supabase project: `parentplus-dev` (`zcgcnycnanqkbdlwojln`), ACTIVE_HEALTHY.
- `config/public-client.json` on `MM/development` points to the approved dev project.
- Existing development records are present and are not run-owned; preserve them.
- The cleanup RPC is SECURITY DEFINER and executable by `service_role` only; authenticated and anon roles cannot execute it.
- No QA-prefixed academies, families, students or batches were present at the time of the read-only preflight.
- Supabase advisor warnings were observed and left unchanged as separate security/performance debt; no schema or security change was made in this recovery packet.
- No production deployment, real communication, payment or non-QA data deletion occurred.


---

## Current status overlay — 3 December 2026

This overlay supersedes stale status wording in the historical rows above. Evidence is linked to the exact non-production commit `13b8520222e5da2c38eff577d32b3b492c5e04b9`.

| ID | Current status | Verified evidence / remaining gap |
|---|---|---|
| QA-01 | PASS | Coach browser sign-in and fresh onboarding screen passed; disposable account cleanup passed in workflow #47053160900. |
| QA-02 | PASS | Parent browser sign-in and fresh onboarding screen passed; disposable account cleanup passed in workflow #47053160900. |
| QA-03 | PARTIAL | `qa_cleanup_parent_plus_run` exists, is SECURITY DEFINER and service_role-only. It has not yet been exercised against a full app-created academy/family journey. |
| QA-04 | BLOCKED | Full authenticated Coach/Parent data journeys have not yet been executed. Current hosted browser suite is read-only. |
| QA-05 | PASS | PR #132 removed the unnecessary VERCEL_TOKEN requirement; exact-commit Vercel status gate passed. |
| QA-06 | PASS | Exact preview deployed SHA `13b8520222e5da2c38eff577d32b3b492c5e04b9`; backend verified as `parentplus-dev`. |
| QA-07 | NOT RUN | Real email delivery, recovery email receipt and invitation delivery not verified. |
| QA-08 | BLOCKED | Test inventory mismatch: 80 workbooks, 2972 source scenarios, 2358 master scenarios, 45 mismatches, 2 missing workbooks. See `testing/archive/QA-WORKBOOK-RECONCILIATION.md`. |
| QA-09 | NOT RUN | Cross-academy data isolation has not been verified through full browser journeys. |
| QA-10 | NOT RUN | AI, voice, photo reading, QR and WhatsApp remain simulated; no live integration or external send is claimed. |
| QA-11 | NOT RUN | Push notification delivery and real email channels not tested end-to-end. |
| QA-12 | NOT RUN | Offline, retry, resume and partial-failure journeys remain unverified. |
| QA-13 | PARTIAL PASS | Hosted Chromium: 16 tests and 57 screenshots. This covers entry/auth validation, not the full feature set. |
| QA-14 | NOT RUN | Performance, concurrency and recovery under load not yet run. |
| QA-15 | PASS | Dated Excel workbook, HTML, CSV, screenshots and companion Auth proof are archived under `qa/reports/testing/2026-12-03/HEADLESS-47053160898-1/`. |
| QA-16 | CLOSED | Report-builder safety fix integrated in PR #132; no production alias fallback; exact preview SHA/backend verified. |
| QA-17 | OPEN | 27 source folders sit outside the builder catalogue; 11 are referenced by the 54-step V3 trace and 16 need supplemental scope review. One of the 27, `child-card`, is an explicitly allowed legacy slice; the remaining 26 are unrecognised by the builder guard. Two catalogue features lack source/workbooks. |
| QA-18 | OPEN | Integrate and verify the run-scoped cleanup RPC in a write-enabled hosted journey before creating relational fixtures. |
| QA-19 | OPEN | Companion Auth workflow evidence is archived separately; report builder still labels provisioning as not performed by its own read-only workflow. Consolidate evidence without misrepresenting the suite. |
| QA-20 | OPEN | One QA Lab keyboard probe still expects the old heading. The action reaches V3 `Post update`; change the existing assertion only after independent review. |

No production deployment or production data mutation was performed.
