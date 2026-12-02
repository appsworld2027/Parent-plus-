# Coach Plus — reusable AI QA operating framework

## 1. Purpose
A tool-neutral quality system for any authorised AI coding/testing tool. It turns the authoritative Coach Plus experience into testable contracts, executes the correct test type at the correct layer, and reports evidence without confusing code existence, a passing fixture test, or a prototype simulation with a verified production integration.

## 2. Source-of-truth and requirement traceability
Authority order:
1. Founder-approved Coach Plus Prototype v3 plus explicit founder decisions.
2. Product requirements reconciled to the prototype.
3. Compatible business rules, architecture and technical specifications.
4. Implementation, tests, scripts and CI.

Every prototype step receives a stable ID `CP-<phase>.<step>` (never reuse IDs). Each ID must link to:
- user outcome and exact prototype screen/interaction;
- acceptance criteria and business rules;
- UI component, service/API/RPC, database table/function and migration;
- unit/component/integration/browser/device scenarios;
- synthetic data IDs and fixtures;
- execution evidence and known limitations;
- status of implementation and status of test execution separately.

Do not infer a requirement from an old PRD, a code comment, or a test expectation when it conflicts with the prototype or a founder decision. Record genuine ambiguity as an open decision; do not silently resolve it.

## 3. Canonical test taxonomy
Use these 20 canonical labels (19 executable disciplines plus one inventory-triage bucket). Existing labels must be mapped to one canonical type; do not create a new spelling for the same discipline.

| Canonical type | Purpose | Primary layer |
|---|---|---|
| Smoke / readiness | App, route, service and core dependencies start and respond | Build, API, browser |
| Unit / domain logic | Pure rules, calculations, validation, state transitions | Browserless |
| Component / UI state | Rendering, interaction, loading, empty, error, disabled, focus | Component |
| Functional / acceptance | User-visible requirement and end-to-end business outcome | API + browser |
| Validation / negative / boundary | Invalid inputs, min/max, malformed data, unexpected states | Unit + API + browser |
| API / integration | Contract, auth, retries, idempotency, error mapping, external adapters | API/service |
| Database / data integrity | Constraints, triggers, RPCs, RLS, grants, transaction history, migrations and totals | Disposable PostgreSQL |
| Authorization / security / privacy | Authentication, roles, RLS, grants, child/family/academy isolation, recipient scoping, IDOR/BOLA and exports | DB + API + browser |
| Concurrency / idempotency | Races, optimistic revisions, duplicate retries, lock behaviour | Real PostgreSQL |
| Failure / recovery / reliability | Offline, timeout, partial failure, lost response, restart, retry | Unit + integration + browser |
| Performance / load | p95/p99, query plans, large rosters, pagination, rate limits | Local/disposable |
| Accessibility | Keyboard, screen reader, semantics, contrast, text zoom, touch targets | Component + browser + device |
| Compatibility / device | Supported viewport, browser engine, Android/iOS, orientation, storage | Browser + physical device |
| Localization / time | Asia/Kolkata, UTC boundary, INR grouping, Indian scripts, Unicode | Unit + browser |
| Observability / audit | Useful structured logs, correlation IDs, actor/time/history, no PII/secrets | API + DB + operations |
| Usability / exploratory | Task completion, clarity, discoverability, cognitive load and exploratory heuristics | Preview/device |
| Browser / external integration | Real navigation and surface behaviour; external adapters are sandboxed or simulated, never real sends | Browser + sandbox |
| Regression | Previously working Coach and Parent journeys remain correct after changes | Unit + API + browser |
| Independent review | Separate evaluator challenges requirements, code, tests and evidence; not builder self-review | Separate reviewer |
| Unclassified / triage | Empty or unmapped legacy label; inventory defect, not an executable test type | Catalogue validation |

Labels such as `Failure/Recovery` and `Failure/recovery`, `Data Integrity` and `Data integrity`, or `Localization/Time` and `Localization/time` must collapse into one canonical type. An empty type is an inventory defect and must be triaged, not silently classified.

## 4. Test levels and when each is mandatory
1. Static checks: formatting, typecheck, dependency/config checks, secret scan, prototype/requirements trace checks.
2. Unit: pure rules and state transitions; fixed clock and deterministic inputs.
3. Component: React Native Web render and user interactions, no real network.
4. Integration/API: real service boundary with controlled fixtures; verify request and response contracts.
5. Database: actual SQL constraints, triggers, RLS, grants and RPC semantics on disposable PostgreSQL/Supabase.
6. Browser E2E: Playwright through the user journeys, including direct URLs and raw API probes where relevant.
7. Device: Android/iOS runtime, keyboard, screen reader, permission prompts, offline/restart and secure storage.
8. Non-functional: accessibility, performance, load, reliability, privacy and observability.
9. Operational: backup/restore, migration rehearsal, logs, deployment smoke and rollback rehearsal.

A green unit suite does not imply browser, database, device or hosted integration coverage.

## 5. Environment policy
| Environment | Permitted use | Prohibited |
|---|---|---|
| Local fixture backend | Routine unit/component/browser flows with fictional data | Real external sends |
| PGlite | Fast SQL, constraints and role-fixture checks | Claiming real concurrent transaction behaviour |
| Disposable PostgreSQL 17 / Supabase branch | Migrations, RLS, RPC, locks, concurrency, security probes and load tests | Reusing production data |
| `parentplus-dev` (`zcgcnycnanqkbdlwojln`) | Read-only metadata/advisors; carefully controlled synthetic positive/negative checks when safe | Destructive tests, load/attack tests, real users or real child data |
| Production | No testing in this assignment | Any writes, test accounts, load, security probes or real messages |

Never use the APVerse project. Never send real WhatsApp/email/SMS/push messages or make a real payment. Verify WhatsApp deep links without pressing Send. Use `@example.test` only with local fixtures; it cannot receive email.

## 6. Deterministic / canonical run contract
Every canonical run records:
- repository, branch, exact commit SHA and dirty/clean state;
- run ID, suite, scenario IDs, test-data IDs;
- environment name and backend type/version;
- fixed clock/time zone, random seed and deterministic fixture version;
- browser/OS/device/viewport and feature flags;
- command, start/end time, exit code, test counts, skips/retries/flakes;
- raw output, screenshots/videos/traces, SQL logs/query plans where applicable;
- final status and defect IDs.

Use fixed dates, fixed Asia/Kolkata timezone, deterministic seed IDs and explicit fixtures. Never rely on live dates, production-like user data, network ordering or generated random IDs without recording the seed. A retry is a new attempt under the same run lineage, not a silent replacement of the original failure.

## 7. Evidence and result statuses
Allowed statuses: PASS, FAIL, BLOCKED, NOT RUN, NOT APPLICABLE, FLAKY.
- PASS: the tester ran the exact scenario and captured direct evidence that the expected result occurred.
- FAIL: reproducible mismatch or failed assertion with steps, expected/actual and evidence.
- BLOCKED: could not execute; state the concrete missing account, environment, dependency, data or permission.
- NOT RUN: not attempted.
- NOT APPLICABLE: explain why the scenario cannot apply to this build; planned/unbuilt feature is BLOCKED for implementation coverage, not N/A.
- FLAKY: inconsistent outcomes; retain all attempts and do not count as PASS.

A status in a prior workbook column is historical only. Never infer PASS from a test existing, code existing, green job with continue-on-error, or a model's statement.

Defect fields: ID, linked CP ID, scenario ID, test-data ID, severity, title, exact reproduction, expected, actual, environment, commit, evidence, frequency, impact, root cause, fix commit, regression test and verification run.

## 8. Severity and execution order
- P0: child safety/privacy breach, cross-academy or cross-family exposure, unauthorised access, data corruption, duplicate financial collection, irreversible loss.
- P1: core journey blocked, incorrect enrolment/attendance/fees, false success, lost user input, incorrect parent communication or major accessibility failure.
- P2: important capability incomplete, workaround exists, limited audience or non-critical reporting/UX defect.
- P3: cosmetic, low-risk copy or minor usability issue.

Execution order is Smoke → P0 → P1 → P2 → P3. Within each priority, run by dependency: database/API contract before browser journeys that depend on it.

## 9. AI-tool workflow and role separation
For every workstream, the coordinating tool must:
1. Load repository instructions, current checkpoint and source-of-truth documents.
2. Create a work packet with bounded scope, parent branch, starting SHA, files allowed, tests and deliverables.
3. Assign independent work to separate tools/agents only when the platform actually exposes them; otherwise execute bounded parallel read-only tool calls and do not claim spawned sessions.
4. Keep product discovery, code implementation, test execution and independent evaluation as distinct responsibilities.
5. Have the evaluator inspect source/test bodies and evidence, not just the builder's summary.
6. Consolidate findings into one issue/gap register and avoid conflicting edits.
7. Commit small coherent changes to the task branch; integrate into the immediate parent through a PR; verify after merge.

Recommended roles:
- Product QA lead: prototype and decision authority, journey map, acceptance criteria.
- Frontend QA: component state, accessibility, responsive/browser journeys.
- API/integration QA: contracts, retries, error mapping, external adapters.
- Database QA: schema, constraints, RLS, grants, RPC, migrations, concurrency.
- Reliability/performance QA: failure injection, load, latency, recovery.
- Evidence auditor: validates statuses, artifacts, coverage and gap severity.

## 10. Coach Plus-specific risk suites
Mandatory cross-cutting suites:
- Coach vs Parent workspace and academy/family isolation.
- Owner vs assistant/staff permissions; assigned-batch boundaries.
- Student/guardian identity, same-name children, sibling and multi-batch scenarios.
- Attendance: no pre-mark, save, correction reason, history, stale revision, assistant first-marks-only.
- Child safety cards: missing is not safe; read failure warning; correct child/academy only.
- Teaching path: draft, edit, approve, version, parent sees latest approved only; no fabricated child progress.
- Class page/listing: verified gate, off by default, unlisted token, no child/exact address leakage.
- Trials: seat capacity race, proposed time not booked before parent confirms, expiry and duplicate prevention.
- Fees: part payments, invoices immutable, reversals, timezone/due dates, no real payment gateway.
- Family communication: recipient preview, no cross-child details, no false sent/delivered state, retry once, manual coach approval.
- Media: private storage, consent at capture/share, revocation, path guessing, retention.
- Account/support: export scope, closure status, report confidentiality and independent support triage.
- Pauses: no double billing, paused child excluded from attendance, historical alerts retained and race-safe resume.

## 11. Canonical commands already present in package.json
Run only in a correctly provisioned local/disposable environment and record each separately:
- `npm run check` — TypeScript + unit + component suites.
- `npm run test:e2e` — Playwright browser suite.
- `npm run test:services` — local Supabase service tests; inspect its guard/readme before execution.
- `npm run test:workspace:postgres` — real PostgreSQL concurrency checks.
- `npm run qa:lab` — lab tests; inspect workflow semantics because historical QA lab steps use continue-on-error.
- `npm run export:web` and `npm run export:android` — platform exports, not device acceptance.
- `npm run test:report` — browserless report.
- `npm run check:baseline`, `npm run check:prototype`, `npm run check:features`, `npm run check:links` — advisory contract/documentation checks unless CI explicitly gates them.

Do not treat `npm run check` as the full QA suite: E2E, services, real PostgreSQL, exports, accessibility/device, security and performance are separate.

## 12. Test-pack and workbook governance
- Preserve existing scenario IDs and test data. Never regenerate over hand-maintained TEST_DATA.csv until the generator merges existing records by stable data_id and rejects collisions.
- Keep canonical source scenarios under feature folders and one master inventory; workbook output is generated, not hand-edited source.
- Use explicit feature slugs aligned to CP IDs; retire or supersede old slugs only after mapping every unique assertion/data row.
- Blank priority is invalid; normalize it to explicit P1 only after confirming the historical README convention and preserve the original source value in an audit column.
- Workbook must include executive summary, product gaps, QA/system gaps, Supabase findings, canonical test taxonomy, scenario type mapping, evidence/source register and run-results template.
- Keep formula-like data values as strings so Excel does not execute them.

## 13. Definition of done
A feature is not done until:
- every relevant CP step has acceptance and test traceability;
- applicable unit, component, API, database, browser and non-functional tests have run;
- no P0/P1 failures remain, or an explicit documented decision exists;
- PASS statuses have direct reproducible evidence;
- failed/blocked/not-run cases and defects are reported without hiding them;
- independent review is completed or explicitly pending;
- test pack and workbook are regenerated safely and reconciled;
- PR is merged into the designated parent and post-merge checks pass.
