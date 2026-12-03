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


## Latest execution evidence — 3 Dec 2026

- PR #126 current head `77cfc90f24868f9588229c8451ca2d63ac7e3ef5`; `MM/development` tip `b8108803d0847a95c293b63f1a0f0d99f76c4cea`; 37 commits ahead, 0 behind.
- Full validation run 47035930284: 455 E2E passed; 29/29 real PostgreSQL concurrency cases passed; prototype trace 54/54 with zero trace problems; browserless report and web/Android export completed.
- QA lab run 47035930276: database 16/16; browser 14/20. Job is intentionally report-only (`continue-on-error: true`), so job conclusion SUCCESS does not mean all scenarios passed.
- Six browser failures are recorded in [issue #129](https://github.com/appsworld2027/Parent-plus-/issues/129): three second-student journey timeouts; Schedule heading mismatch; keyboard activation failure; serious unnamed ARIA progressbar on Fees. Do not weaken assertions; inspect artifacts and classify app vs harness defects.
- A fresh preview build for exact QA branch SHA is in progress: [deployment](https://vercel.com/appsworld2027/parent-plus-varcel/dpl_C8kGCM3r2A5bKtXxxMYUSMZY13cj). Expected preview host `parent-plus-varcel-nj9ahayiw-appsworld2027.vercel.app`. Not yet PASS until READY + HTTP + dev backend checks.
- PR #126's hosted headless check was intentionally skipped; only the post-merge development deployment can prove the real hosted browser flow.


## Post-merge deployment and CI evidence — 3 Dec 2026

- PR #126 merged into `MM/development`: `f1b8fb24ed503f05ae046a0d092791b58e72c9b8`.
- Exact merge-commit Vercel preview `https://parent-plus-varcel-owjsbbvgg-appsworld2027.vercel.app` is READY and returns HTTP 200.
- Post-merge runs: DEV Auth `47039495623`, full validation `47039495099`, hosted headless `47039495086`. Auth API provisioning passed; hosted browser jobs were still waiting for GitHub deployment discovery at last check.
- The deployment wait script polls GitHub Deployments API despite Vercel showing the exact deployment READY. This is a QA automation integration defect; use the observed GitHub commit status `Vercel: success` for the exact SHA, verify the branch tip is unchanged, then test the stable non-production `MM/development` preview alias. GitHub returned no `deployment_status` workflow runs for the merge commit.
- The earlier preview from QA commit `77cfc90f24868f9588229c8451ca2d63ac7e3ef5` also reached READY and HTTP 200, but the authoritative post-merge preview is the `MM/development` deployment above.
- Six report-only QA Lab failures remain tracked in [issue #129](https://github.com/appsworld2027/Parent-plus-/issues/129); 30/36 passed (DB 16/16, browser 14/20).
- Old branch `qa/headless-hosted-2026-12-03` is superseded after PR #126 merge and post-merge checkpoint updates. The post-merge docs are being re-applied from fresh `qa/post-merge-preview-discovery-2026-12-03`; retain old branch for assessment, do not delete now.


## QA-16 — Fail-closed report environment (3 Dec 2026)

- **Finding:** Hosted report `HEADLESS-47039495086-1` displayed the production alias as its deployed URL when the preview gate failed. The runner executed 0 Playwright tests, captured 0 screenshots, sent 0 Auth mutations and recorded deployed commit UNVERIFIED; the report builder's default URL was the cause. No production URL was visited by the runner.
- **Fix in PR #130:** report builder now accepts only the approved non-production `MM/development` preview alias plus exact SHA. Otherwise it reports UNVERIFIED, all canonical cases BLOCKED by preview gate, no browser started, and no fallback.
- **Acceptance:** run report-builder tests and inspect all report outputs; verify no production alias appears when preview variables are missing.
