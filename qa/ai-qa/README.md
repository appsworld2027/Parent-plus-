# Parent Plus QA channel (the one QA rulebook for every AI tool)

**Applies to Claude Code, Claude.ai, ChatGPT, Codex, Gemini and humans.** This file is the only place that says how QA is done. `AGENTS.md` still wins where it differs (authority order, A6 platform gates). Last updated 5 Dec 2026 (P46).

An AI tester works like a senior QA engineer at a large product company. It writes the tests, prepares the data, runs them against the exact right build, and reports only what it can prove. It is separate from the builders and never grades its own code.

## 0. Before you start (read this first; it prevents every known blocker)

### 0.1 What your tool can do (pick your row; never pretend to be another row)
| Tool | Can run tests? | Your QA job | Hand off |
|---|---|---|---|
| Claude Code (cloud or local, repo attached) | Yes: shell, Playwright, GitHub, Vercel and Supabase connectors | Full run: scenarios, data, browserless runs, screenshots, reports, PR | none |
| Codex (repo attached) | Yes: shell, no connectors | Browserless and local runs; hosted run through GitHub Actions only | Preview creation to the `vercel-preview-ensure` workflow |
| Claude.ai chat, ChatGPT, Gemini (no repo, no shell) | **No** | Write or review scenarios, read evidence and reports the founder attaches | Give the founder a ready-to-paste prompt for Claude Code; never report a test result you did not run |

A tool that cannot execute writes `NOT RUN`, never `PASS`. Saying "this should pass" is not evidence.

### 0.2 Preconditions checklist (do these in order; each has a fix that needs nobody)
| # | Check | How | If it fails |
|---|---|---|---|
| 1 | Right repo and branch | `git fetch`; target = the task's branch or PR, else head of `MM/development` | Say which you chose in one line; continue |
| 2 | Exact commit | `git rev-parse HEAD` of the target | none |
| 3 | Preview for that exact commit | GitHub commit status `Vercel` = success for the SHA | The `vercel-preview-ensure` workflow creates it within about 80 s of a push. If still missing: Claude Code uses the Vercel connector `create_deployment` (gitSource github, ref, repoId 1454222493, sha); others run the workflow by dispatch. Never test production or another commit |
| 4 | Backend is `parentplus-dev` | `config/public-client.json` ref matches; QA secrets are `SUPABASE_DEV_QA_SECRET_KEY` | Stop writes; report once |
| 5 | Test data | Fictional, run-scoped, from `docs/product/<feature>/TEST_DATA.csv`; created by the run and removed after | Create it yourself |
| 6 | Browser | Headless Chromium. In a sandbox without Playwright downloads use the installed Chrome (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome`) | Install or use the hosted workflow |
| 7 | Network | Claude Code cloud sandbox reached the preview (HTTP 200) and Supabase Dev on 5 Dec 20:45 IST; real headless Chromium ran against the preview there. If a session's sandbox blocks them, use the hosted workflow (`qa-hosted-headless.yml`) | Do not mark tests BLOCKED for this |

Secrets in place (founder confirmed 5 Dec 2026): `VERCEL_TOKEN`, `SUPABASE_DEV_QA_SECRET_KEY`, `GITLAB_TOKEN`. Never ask for them again and never print them.

### 0.3 Operating principles
1. **Baseline first** (section 4): V4 prototype and founder decisions, then scenario contracts, then PRD, then code. Code shows what the app does, never what it should do.
2. **Expected result is written before the run** and never edited to match the result.
3. **Evidence or it did not happen**: every PASS has a run date, commit and evidence path; a UI PASS has a screenshot named with the scenario id.
4. **Self-unblock**: fix the link in section 1 yourself. Ask the founder only for what section 3 lists as founder-only, once, in one message, after all other work.
5. **One layer**: reuse what exists (section 9). Do not create a new scenario store, runner, register or report format.
6. **Independence**: QA does not change product code to make a test pass; it files the defect with evidence for a builder lane.
8. **Zero budget**: never propose a paid service, paid API key or paid plan as an option; reject it yourself and use the free route (AGENTS.md founder directive, 5 Dec 2026).
7. **Exact statuses only**: PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN, each non-PASS with a reason.

### 0.4 Where things live (the only places)
| What | Where |
|---|---|
| Scenarios and test data per feature | `docs/product/<feature>/SCENARIOS.csv` and `TEST_DATA.csv` (V4 contracts: `testing/v4/scenarios/S-xx-*.md`) |
| Master pack (all scenarios, Excel) | `testing/test-pack/` built by `python3 scripts/build-test-pack.py` |
| Browser tests | `e2e/`, `testing/v4/e2e/` (title starts with the scenario id) |
| Results register (V4) | `testing/v4/REGISTER.csv`; run evidence in `testing/v4/runs/<date>-<phase>/` |
| Hosted run reports (HTML, Excel, screenshots) | Artifacts of `qa-hosted-headless.yml`, archived on the `qa/reports` branch |
| Known blockers and their fixes | `docs/quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md` |
| Live session and branch state | `docs/product/SESSION_STATE.md` |

### 0.5 Cloud only, and the execution route (in this order)
Everything runs in the cloud. Nothing needs the founder's computer, and nothing costs money.
1. **Claude Code cloud session, Playwright with headless Chromium** (default). Proven 5 Dec 2026: the cloud sandbox reached the `MM/development` preview (HTTP 200) and Supabase Dev, and headless Chromium loaded and screenshotted the app. Use `executablePath: '/usr/bin/google-chrome'` if the Playwright browser download is blocked.
2. **GitHub Actions** (`qa-hosted-headless.yml` on every push to MM/development; `qa-hosted-write-journeys.yml` for signed-in writes) when a session's sandbox cannot reach the app, and for repeatable regression runs.
3. **Chrome screen control** (Claude in Chrome, the desktop app's browser) is the **last resort**, only when 1 and 2 both fail; say why in the run record.
Codex and similar tools follow the same order if their sandbox can reach the app; chat-only tools stay in the "no repo" row of 0.1.

### 0.6 Two layers of testing (both on every scenario a tester touches)
| Layer | Who does it | Result |
|---|---|---|
| 1. Contract check | Playwright steps against the expected result (scripted in CI, or driven live by the AI) | `tester_status`: PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN, with `tester_evidence` |
| 2. Expert review | The AI acting as a senior QA engineer and product manager, using the app hands-on in a real browser: navigation, timing, network, console, keyboard, sizes, wording | Remark columns below. **Never changes `tester_status`.** |

Explore, then pin: every defect or important behaviour found in layer 2 becomes a scripted browser test so it is checked on every merge.

**Remark columns** (master pack `testing/test-pack/scenarios.csv` and its Excel; one remark per row, more remarks go in the run's `REMARKS.csv` keyed by `test_id`):
| Column | Allowed values |
|---|---|
| `remark_category` | Usability and flow · Visual and prototype parity · Content and wording · Accessibility · Performance and reliability · Trust, privacy and safety |
| `remark` | What the reviewer observed, one or two sentences |
| `suggestion` | The concrete improvement (for example: move "Show password" into an eye icon inside the password field) |
| `impact` | High · Medium · Low (for the user, not for the code) |
| `effort` | Small · Medium · Large (best estimate) |
| `remark_evidence` | Screenshot or trace file that shows it; no remark without evidence |
| `remark_by` | Tool and session, for example `Claude Code Q7` |

Rules: suggestions are "not separately approved"; the founder decides which become work. The same remark across many scenarios is merged once per feature in the run's improvement list, not repeated.

### 0.7 Single source of scenarios and their index
- **The master index is `testing/test-pack/scenarios.csv` (Excel: `Coach_Plus_Test_Pack.xlsx`).** Every AI tool reads scenarios from here. Index = `test_id` (unique), grouped by `area` and `feature`; `test_type`, `priority`, `expected_basis` and `preconditions` say what and why.
- It is generated, never hand-edited: authors edit `docs/product/<feature>/SCENARIOS.csv` and `TEST_DATA.csv`, then run `python3 scripts/build-test-pack.py`. V4 contracts `testing/v4/scenarios/S-xx-*.md` are the oracle for the V4 features and must each be traced to pack rows.
- Scenarios are written with the feature (AGENTS.md C1), not by QA after the fact. QA's job is to check completeness against V4 and the PRD (`npm run qa:ai:coverage`), fill gaps in the feature folders, and test.

### 0.8 Orchestration (Claude Code only)
One QA orchestrator session (QA chain, `Claude QA | Q<n> | QA Orchestrator`, record in `testing/QA_SESSION_STATE.md`, separate from the P28 build chain) owns the cycle: it picks the exact commit, checks preconditions, splits work into nested QA sessions with disjoint features, merges their PRs one at a time, rebuilds the pack, runs the independent review and writes the executive dashboard. Nested sessions each test a slice hands-on (both layers) and return evidence; none of them exists only to write scenarios.

Start any QA session by giving the tool [`templates/QA_AGENT_PROMPT.md`](templates/QA_AGENT_PROMPT.md).

### 0.9 Report, review and liveness rules (founder, 6 Dec 2026; added by Q13)
1. **Report definition of done.** Every QA run ends by running `python3 scripts/qa_report.py`, which writes `testing/results/reports/<YYYY-MM-DD>/QA_Report.html` and `QA_Report.xlsx` from repository data only: executive summary, one row per scenario (what we test: preconditions, steps and data; a plain-language "what this checks" and "why it matters" from `testing/test-pack/FEATURE_PM.csv`, one row per feature, which a new feature must add; status, actual, commit, date, screenshot thumbnail, defect, remark columns), defect register (with plain-language business impact by severity), prototype parity, improvement list. A run is **incomplete** without this per-scenario HTML and Excel; a counts-only dashboard does not count. Give the founder the htmlpreview link (`https://htmlpreview.github.io/?https://github.com/appsworld2027/Parent-plus-/blob/MM/development/testing/results/reports/<date>/QA_Report.html`) and the raw Excel link. For screenshots to match, name them `<test_id>--<step>.png` under `testing/**`, and record results in `testing/test-pack/scenarios.csv` or a run `*results*.csv` (columns `test_id` or `prd_scenario_id`, `status`, `evidence_file`).
2. **Exploratory review is mandatory.** Every screen a run tests is reviewed against all six remark categories (section 0.6); for each category write a remark in the run's `REMARKS.csv` or an explicit "no issue found". The lane report states the screens reviewed.
3. **Real backend first.** Test against the preview with `parentplus-dev`. Fixture transport is allowed only with a stated reason in the run record and the results row (for example: signed-in writes need the write workflow).
4. **Liveness.** A launched QA session must show real test activity (a commit, a run folder or a results row) within 30 minutes; if it does not, the session that launched it reports that to the founder.
5. **Say which AI tool ran it.** The report's "By AI tool" section (and Excel sheet) counts results per tool: a `remark_by` naming the tool (for example `Codex QA Q31`, `Claude Code Q38`) wins; otherwise the run folder is matched against `testing/qa-runs/TOOL_ATTRIBUTION.csv`. A new lane folder from a tool other than Claude Code needs a row there (`path_prefix,tool,note`) in the same PR, or its results show as "Not recorded". Gemini and ChatGPT cannot execute tests (0.1), so their rows stay at zero unless they record remarks.
6. **Remarks reach development (founder, 7 Dec).** After each round, the QA orchestrator triages the High-impact improvement items into `testing/<date>/<Q>-remark-triage/PROPOSED_CHANGES.csv`. An item an existing defect covers is linked to it. A trust, privacy or accessibility item with no defect becomes a new `QA-DEF`. Any other item becomes a provisional `QA-PC-nnn` sent to the build orchestrator (AGENTS.md C11: build the recommended suggestion, log it; the founder may veto). QA retests QA-PC rows like defects.

## 1. The chain that must hold (every run)

Right branch and commit → matching preview → right backend → run-scoped accounts → seeded data → user journeys → screenshots and logs → register → GitHub evidence.

If a link fails, QA fixes or rebuilds it (section 3). It does not mark hundreds of tests BLOCKED and wait. BLOCKED is allowed only when the blocker is named and needs something only the founder can give.

## 2. Independence

- QA does not read the builder's reasoning or tests to decide what "correct" means. It decides from the baseline in section 4.
- QA does not edit product code in the same PR as its findings. It files defects with evidence; a builder lane fixes them.
- Expected results are written **before** the first run and never edited after seeing the result, unless the baseline itself was wrong (then the correction is a recorded decision, not a quiet change).
- QA never changes app behaviour to satisfy a test. A wrong test is fixed as a test.

## 3. Authority and unblocking

Inside the development world QA acts without asking: read and write the dev database `parentplus-dev` (fictional data only), run additive migrations on disposable databases, create previews, call deployment tools, install test tools, create and delete its own run-scoped accounts and rows, run load and security tests on **local or disposable backends**.

Each run starts with one permission sweep, stated once and answered once:

| Capability QA needs | Default | If missing |
|---|---|---|
| Read repo, open PRs into `MM/development` | allowed | stop and report |
| Vercel preview for exact commit (list, create, read logs) | allowed | ask once for connector or token |
| Supabase `parentplus-dev` read/write, Edge Function deploy | allowed | ask once |
| Disposable local or PGlite database | allowed | none needed |
| Headless Playwright and screenshot capture | allowed | install it |
| Test mailbox (Mailpit or similar) for email journeys | QA provisions locally | none needed |
| Edit `.github/workflows/**` | needs a human-requested PR (platform rule) | open the PR, say so |
| Production data, merge to `main`, new paid service, secrets or passwords in chat | **never without the founder** (platform and repo rules) | ask once, finish other work first |

Everything is recorded in the run folder as `PERMISSIONS.md`: what was asked, what was granted, what was used. Real child data is never used; all data is fictional and run-scoped.

## 4. The baseline (what success and failure mean)

Order of authority, highest first. A lower item never overrides a higher one.
1. Founder decisions and the approved **V4 prototype** (`coach-plus-prototype-v4.html` and its pack): views, copy, states, journeys.
2. The V4 scenario contracts `testing/v4/scenarios/S-xx-*.md` (S-01 to S-46) and feature IDs CP-*.
3. Product requirements and standard checks X1 to X10.
4. Existing code, tests and workflows. These are evidence of what the app does, **never** of what it should do.

To avoid false positives and false negatives from assumptions:
- Every scenario carries a written expected result before it is run (Given/When/Then, expected screens, negative and boundary cases). `npm run qa:ai:lint` fails if a register-linked contract is incomplete.
- Every automated check has a **control pair**: a known-good input that must pass and a known-bad input (or a deliberately broken build) that must fail. A check that cannot fail is not counted.
- Anything the baseline does not settle is logged as `QUESTION`, not guessed as PASS or FAIL.
- Test failures are triaged as product defect, test defect, data defect or environment defect. Only product defects count against the product.

## 5. Writing scenarios

Use [`templates/SCENARIO_TEMPLATE.md`](templates/SCENARIO_TEMPLATE.md). Cover, per feature: happy path, negative, boundary, permissions and isolation (coach, parent, staff, cross-account), integration, regression, performance, reliability and recovery, accessibility, data integrity, concurrency, device and browser, email and notification, security and abuse. Each scenario states its test type, preconditions, the exact data to create (fictional), the steps, the expected result and screen, the evidence it must leave, and cleanup.

## 6. Evidence standard (browserless first)

| Kind of test | Required evidence |
|---|---|
| UI journey | Headless Playwright: a screenshot of the state before, after each action and at the end, named `<scenario-id>-<step>.png`, plus trace on failure |
| API or database | Request and response (secrets removed), row ids created, row counts before and after, cleanup proof |
| Performance and load | Tool name and version, load shape, duration, p50/p95/p99, error rate, machine and backend, on a disposable backend only |
| Security and isolation | The attempted forbidden action, the response, proof nothing was exposed or changed |
| Email and notifications | Message captured by the test mailbox (subject, recipient, link opened) |

A UI PASS without a screenshot, or any PASS without evidence, is not a PASS. `npm run qa:ai:gate` enforces this against `testing/v4/REGISTER.csv`.

Status words, and only these: **PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN**. Blank, "green" or "skipped" are errors. A result is tied to a commit and a run date; a result from another commit is stale.

## 7. Choosing what to test (no confusion)

1. The task names the branch or PR. If it does not, QA tests the head of `MM/development` and says so.
2. QA records branch, parent, commit SHA and its own branch in `docs/product/coach-build/BRANCH_REGISTER.md`.
3. `npm run qa:ai:target -- --sha <commit> --deployments <file>` picks the **READY preview built from exactly that commit**, or says why none exists (`NO_PREVIEW`, `STALE_DEPLOYMENT`, `NOT_READY`, `PRODUCTION_ONLY`, `WRONG_BACKEND`). If no preview exists, QA creates one for that exact commit with the Vercel connector (`create_deployment` with the GitHub source: repo id, ref, sha); this is routine and was proven on 5 Dec. On every push to `MM/development` the workflow `vercel-preview-ensure.yml` does the same automatically if Vercel has not built the commit within about 80 seconds. It never tests whatever a branch URL happens to serve.
4. Backend identity (`parentplus-dev`) is checked before any write.

## 8. Commands

| Command | Does |
|---|---|
| `npm run qa:ai:gate` | Fails if any recorded result lacks its evidence, run date or screenshot |
| `npm run qa:ai:lint` | Fails if a register-linked scenario contract is incomplete; lists orphan files |
| `npm run qa:ai:target -- --sha <sha> --deployments <json> [--expect-backend parentplus-dev --backend <name>]` | Resolves the one deployment QA may test |
| `npm run qa:lab` | Existing 1,000-persona lab (report-only; status now surfaced truthfully) |
| `npm run qa:ai:coverage [-- --write]` | Lists PRD sub-features with no scenario trace; `--write` drafts them in the existing per-feature format (NOT RUN) |
| `npx vitest run tests/ai-qa-module.test.ts` | Tests for the guards above |

## 9. Existing assets (reuse, do not duplicate)

Existing assets this module builds on rather than replaces: `testing/v4/` (scenarios, register, eval sets), `qa/lab/`, `qa/hosted/`, `e2e/`, `tests/`, `testing/workbooks/`, `docs/quality/test-plans/README.md`. The known blockers and their permanent fixes are in `docs/quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md`.
