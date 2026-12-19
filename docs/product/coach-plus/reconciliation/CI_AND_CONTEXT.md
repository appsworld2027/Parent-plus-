# Coach Plus CI, branch and agent-context audit
30 Nov 2026, `f09a898`, before the fixes listed in AUDIT.md. Edits proposed below are not all applied: AUDIT.md says what was. Paths marked P are protected and unchanged.

## CI/workflows and agent context audit (HEAD f09a898, MM/development)

Nothing in the repo was edited. One read-only fetch per maintenance branch (updates FETCH_HEAD and fetched objects only). GitHub calls were GET only.
Executed: check-doc-links, check-feature-docs, check-prototype-trace, and own backtick-path scan (audit/linkcheck.py). No app tests, Playwright or exports were run.
P = protected path (change only by human-requested PR). "no" = not protected. Labels: VERIFIED (read or observed), INFERRED, NOT CHECKED.

### 1. CI / workflows (report only; all workflow rows are P=yes)

#### Which event runs what (VERIFIED from YAML)
| Event | Runs |
|---|---|
| push MM/development | GitLab Mirror ONLY. No tests, typecheck or export (mirror.yml:5-9; checks.yml:5-7). Recent run list agrees |
| push main | Mirror; full validation unless the change is only *.md or docs/images (checks.yml:6-7) |
| pull_request (any base) | full validation (postgres concurrency, browserless report, Playwright incl. e2e/acceptance, web+android export); adapter; contract-lock; protected-paths; QA lab if paths match (qa-lab.yml:9); AI agents on `labeled` |
| schedule | AI agents hourly; QA lab nightly; mirror 6-hourly |
| manual only | android-preview, local-service-tests (test:services) |
| never | check:features, check:prototype, check:links, docs/archive/scripts/audit-coach-plus-coverage.py, prepare:* (no workflow calls them) |

No PRs are open, so direct MM pushes (e.g. HEAD f09a898) get no validation.

#### Findings
| # | path:line | Quote | Finding / risk | Proposed edit |
|---|---|---|---|---|
|W1|checks.yml:4-6|"validated through its open integration PR"|VERIFIED assumption false now: 0 open PRs, MM push runs no checks|Add MM/development to push.branches (concurrency block already cancels stale runs; accept some PR duplication) or keep a standing MM->main draft PR|
|W2|.ai-org/manifest.json:64-65; checks.yml:54-70|`"foundation"` is the only requiredChecks entry|VERIFIED: `foundation` no longer runs typecheck or unit tests (moved to browserless-report). A loop gating on requiredChecks alone could pass with red unit tests (INFERRED; loop code external, branch protection NOT CHECKED)|requiredChecks: ["foundation","browserless-report","workspace-concurrency"]; check branch protection. P|
|W3|checks.yml (5ab1af5 removed step); scripts/test-report.mjs:78|`const ok = sum('failed') === 0;`|VERIFIED: old JUnit step failed on skipped or empty results; now skips pass. An empty suite with a result file also passes|In test-report.mjs (P=no) fail on total 0; fail on unexpected skips|
|W4|ai-agents.yml (schedule runs on main)|"AI agents schedule main startup_failure"|VERIFIED from API: latest hourly run (17:17Z) and the 15:38 issue_comment run are startup_failure; of recent schedule runs listed, 4 AI agents startup_failure, 56 skipped. Cause NOT CHECKED (Actions detail blocked/reusable workflow external)|Open the run page; fix or disable the schedule|
|W5|ai-agents.yml:58,71-76|`if: github.event_name == 'schedule' \|\|`|VERIFIED: loop-advance and loop-command are NOT gated by UNATTENDED_AGENTS (only agent, resume are). AGENTS says agents off/on only by founder. loop-command has no actor filter here (external may filter: NOT CHECKED)|Gate loop-advance on vars.UNATTENDED_AGENTS; confirm actor check|
|W6|qa-lab.yml:28-33,49|`continue-on-error: true`|VERIFIED: PR run is green whatever the lab finds; only scheduled failures open an issue. Issue #43: QA-LAB-DB-16 (Needs you query vs oracle, qa/lab/persona-db.test.ts:178) failed in the original and 7 nightly comments, latest 29 Nov 21:19Z. Green PR "success" is not evidence. Root cause NOT CHECKED; may be oracle (7-day rule) drifting from the app|Fix DB-16 (qa/lab, P=no) against the current Needs-you contract; then drop continue-on-error on the DB step|
|W7|qa-lab.yml:9|paths list|PR filter omits package.json, scripts/**, playwright.config.ts|Add them|
|W8|ai-org-adapter.yml:12|`feedback.test.mjs \|\| true`|VERIFIED no-op step|Delete line|
|W9|ai-org-adapter.yml:11|`m.protectedActions.length<5`|Removing "legal-privacy" from manifest.json:56 (see C-table) breaks this check|Change both in one PR (<4)|
|W10|android-preview.yml:3,9,14,26-30,88-96; scripts/github-build-status.cjs:6-10|"Later pushes on the same branch supersede"|VERIFIED: manual only, so push comment and :14 condition are vestigial; script creates/writes a `build-status` branch, needing a branch-register entry under the Zero Unmerged policy (INFERRED). No `build-status` head exists now. scripts/diagnose-build.cjs has no workflow caller|Remove dead condition; upload status as artifact; retire diagnose-build.cjs and DEVELOPER_GUIDE mention|
|W11|contract-lock.yml:12, protected-paths.yml:8, ai-agents.yml:43..74|`@main`|External mutable refs; contents NOT CHECKED|Optional: pin SHA|
|W12|e2e/prototype-visuals.spec.ts:16-17 (P=no)|`ParentPlus_Coach_Tutor_App.html`|VERIFIED: runs in required `foundation`, uses OLD Coach/Tutor HTML as "independent visual oracle". A Coach Plus restyle that diverges goes red, pushing agents back to old design. AGENTS.md:36 warns, CI still enforces|Remove coach-role assertions (keep Parent/Aurora); replace with Coach Plus token tests (tests/component/coach-palette.test.tsx exists per restyle ACCEPTANCE)|
|W13|e2e/acceptance/coach-needs-you*.spec.ts (P)|"LOCKED acceptance tests"|Contracts reference old prototype (docs/product/coach-needs-you/ACCEPTANCE.md:4, needs-you-fees-overdue/ACCEPTANCE.md:4). Locked behaviour may block Coach Plus changes (e.g. 7-day feedback queue vs rotation; INFERRED)|Change only with a human-requested contract PR|
|W14|qa/lab/persona-journeys.spec.ts:113|`mustNot: [...PP-F\d\d]`|Fine: guards against prototype mock data|none|

pull_request_template.md: no obsolete reference found (VERIFIED). playwright/vitest configs: no duplicates; lab config reuses base. Playwright sets only EXPO_PUBLIC_ENABLE_PARENT_ATTENDANCE (playwright.config.ts:24); other flag paths coverage NOT CHECKED. check-doc-links.mjs:1 claims "backticked repo paths" but only checks markdown-style links (VERIFIED) -> add backtick check or fix comment. check-prototype-trace: 54/54, 0 problems; it reads prototype/src only for step views, not behaviour. check-feature-docs: 39 ticked, 3 gaps (coach-plus-baseline: CSV, workbook, founder row); its regex ignores unticked.

#### Issues (open PRs: none per brief)
- #49 Discovery: child onboarding (26 Nov). Pins base 710082b, "Keep the feature contract approval gate", isolated pilot. Stale base and conflicts with Part 1 / 29 Nov no-wait. Do not execute as written: comment superseding or close.
- #46 Build needs-you-fees-overdue (23 Nov). BACKLOG ticks it; stale stacked-branch instructions. Likely close after confirming locked spec passes (NOT RUN).
- #43 QA lab nightly: live failure, see W6.

#### Branches
- maintenance/avoid-duplicate-dev-validation-20261129 (67a3def, 1 ahead, base 4c3a2c6): only checks.yml push.branches -> [main] + comment. VERIFIED already in HEAD. Tip-vs-HEAD differs only by HEAD's later concurrency block and PR template additions. ALREADY INTEGRATED by content. Do not merge. Note it is the source of W1.
- maintenance/consolidate-parent-plus-actions-20261129 (5ab1af5, 3 ahead, base e28e186): delete browserless-report.yml, add browserless-report job, remove foundation typecheck/unit/JUnit steps, mirror hourly->6h. VERIFIED all present in HEAD (tip is older: still pushes MM/development, lacks concurrency). Merging would regress. ALREADY INTEGRATED by content; side effects W2, W3 and AGENTS.md:90.
- p0/private-ai-org-connectivity: API compare 58 ahead, 420 behind; touches .ai-org/manifest.json, ai-agents.yml, new ai-org-connectivity.yml, contract-lock.yml, protected-paths.yml, AGENTS.md, a test. Preserved by founder; diff content NOT reviewed.
- ls-remote also shows maintenance/cancel-stale-validation-runs-20261129 and others; containment taken from brief, not re-verified. main is 8 behind MM/development, 0 ahead. docs/product/OPEN_ISSUES.md:26 (I-12, "PR 63 open") is stale; so likely is I-5 (:19, "PR 64 is open"; SESSION_STATE says merged).

### 2. Agent context (all P=no unless marked)

CLAUDE.md:5 and AGENTS.md:35-36 are correct. Risks are what they and others still send agents to.

#### High
| ID | path:line | Quote | Risk | Exact proposed edit |
|---|---|---|---|---|
|C1|AGENTS.md:59|"`PROGRESS.md`, `PRD.md`, `founders/product/PARENT_PRD.md`"|Tells every agent to read old PRD as "current requirements"; contradicts :36|Replace :58-59 with: "Coach app: `docs/product/SESSION_STATE.md`, then `docs/product/coach-plus/START_HERE.md`. Parent app: `PRD.md`, PARENT_PRD.md, PARENT_MODULE.md. PROGRESS.md and PRD.md are history for the coach app."|
|C2|PROGRESS.md:1,3-5|"latest saved Coach and Parent prototypes' exact colors"|Title says Coach Plus; body is 19 Nov log with old prototype as target; ai-workspace/README.md:11 says keep current status here|Insert under :1: "> Historical log. Current status: docs/product/SESSION_STATE.md. Coach/Tutor prototype references below are superseded by Coach Plus." And ai-workspace/README.md:11 "in PROGRESS.md" -> "in docs/product/SESSION_STATE.md"|
|C3|AGENTS.md:54; founders/product/CONSOLIDATED_PRODUCT_ROADMAP.md:3|"Canonical destination acceptance remains in `PRD.md`"|Mandatory read, no banner, makes PRD canonical; fee collection shelved (:61)|Add banner: "17 Nov history. Coach app: Coach Plus START_HERE wins."; AGENTS:54 append "(history for the coach app)"|
|C4|AGENTS.md:115, :123; BACKLOG.md:3-4|"founder-approved Feature Contract"; "Maya turns it into a Feature Contract for founder approval"|Contradicts Part 1 and :138-142; agent stops to wait|:115 -> "Feature Contract (AI-drafted, recommended option, labelled not separately approved; no wait)"; BACKLOG:4 -> "drafts a Feature Contract and builds without waiting". :122 keep only release /approve (platform PR). Also governance/DECISIONS.md:9 add superseding row; docs/ai-memory/PRODUCT_BRIEF.md:10 "an approved contract" -> "a contract" (ai-memory changes by reviewed PR)|
|C5|docs/product/coach-plus/REQUIREMENTS.md:9; :324|"every new requirement ... is a proposal until a founder approves"; "build only after founder approval"|Second-highest coach source blocks building; START_HERE says no wait|Add after :3: "30 Nov: AGENTS Part 1 and START_HERE replace approval waits in this file: take the recommended option and log it." :324 -> "Parked: not in current scope; needs a payment provider."|
|C6|REQUIREMENTS.md:10, :3|"draws on PRD.md and the code on main at commit 30f2f2f"; "once created"|"Now" column and statuses obsolete (banner partly warns)|:3 "use GAP_TABLE.md once created" -> "use PROTOTYPE_TRACE.md and GAP_TABLE.md"; mark :10 historical. GAP_TABLE is dated 29 Nov (+P5): label its date; row-level currency NOT CHECKED|
|C7|docs/product/coach-plus/DECISIONS_LOG.md|only 2.1-F1 logged (:9)|My Week/2.1-F1 conflict has a logged change but REQUIREMENTS.md:62 unamended. Searches for D-15 and D-30 found no entry (REQUIREMENTS.md:251,445-451); no resolution found for Owner correcting attendance, 1.3-F2 profile check (START_HERE.md:47 still requires it) or D-30 pilot scope|Add rows: D-15 stands (only coach; Owner correction is a defect unless founder changes it); D-30 scope; annotate REQUIREMENTS.md:62 "changed 29 Nov, see log"|
|C8|docs/product/BACKLOG.md ticks; docs/archive/founders/02-status.md:7; founders/01-product.md:16|"29 of 29 backlog lines"|Stale: now 39 ticked + 1 open (pilot-polish). "Ticked/built" is not parity with v3 prototype (TRACE has Partly rows e.g. :30-31,:47)|Replace counts with "see BACKLOG.md; ticked does not mean prototype parity; see PROTOTYPE_TRACE.md"|

#### Medium
| ID | path:line | Quote | Risk | Edit |
|---|---|---|---|---|
|C9|AGENTS.md:90|"via `.github/workflows/browserless-report.yml`"|Broken (VERIFIED deleted); agent may recreate it|"via the `browserless-report` job in `.github/workflows/checks.yml` (runs on PRs and pushes to main, not on MM pushes)"|
|C10|AGENTS.md:77|"Do not merge a pull request without explicit approval, except"|Conflicts Part 1 C (main is platform confirmation only)|"Merges to main need the platform confirmation (/approve); other merges follow BRANCH_MANAGEMENT.md."|
|C11|SHARED_DEVELOPMENT_WORKFLOW.md:12; :21 (docs/engineering/development/)|"Coordinate shared architecture... with both owners before"; "checks also run for... pushes to `MM/development`"|Mandatory via AGENTS:77. :12 adds gate; :21 false and would let agent assume CI ran|Delete :12; :21 -> "Pushes to MM/development run no checks; run npm run check, test:e2e, exports yourself or open a PR."|
|C12|PRD.md:19 and :594|"latest saved Coach/Tutor upload3 ... authoritative"; "## 6. Coach/Tutor App requirements"|Top banner helps; section-level or search readers miss it|Add under :594 "Superseded for the coach app by Coach Plus START_HERE"; same at :19|
|C13|README.md:9,17; START-HERE.md:16|"Full product requirements for Parent and Coach"|Entry points present PRD as coach requirements; README lacks Coach Plus link|Relabel "19 Nov PRD (Parent; history for coach)"; add README link to START_HERE; START-HERE "prototypes" -> "old visual references"|
|C14|docs/engineering/design/PROTOTYPE_VISUAL_REFERENCE.md:8|"## Authoritative files and cascade"|Detailed old Coach tokens/nav (Post tab, stars icon) under "Authoritative"; banner only at top|Rename "19 Nov files (Parent authoritative; Coach historical)"|
|C15|docs/archive/engineering/DEVELOPER_GUIDE.md:26,29,37|"Fee collection/gateway work is shelved"; "PRD.md: product requirements"|Old priorities; docs/prototypes/ now only pointer stubs (:26)|Mark section historical; :37 point coach to START_HERE; :26 -> founders/prototypes/|
|C16|founders/product/COACH_FEEDBACK_RESET.md:44|"`docs/prototypes/ParentPlus_Coach_Tutor_App.html`... Match their tokens, layout and interactions"|Imperative to match old coach design; path is a 193-byte stub|Prefix "Historical (16 Nov):"; fix path|
|C17|founders/product/PRODUCT_DECISIONS.md:3, PD-01..08|"Requirements remain in [PRD.md]"|No banner; one academy, payment links|Add history banner pointing to coach-plus/DECISIONS_LOG.md|
|C18|docs/product/coach-needs-you/ACCEPTANCE.md:4; needs-you-fees-overdue/ACCEPTANCE.md:4|"Prototype reference: `founders/prototypes/ParentPlus_Coach_Tutor_App.html`"|Old baseline for Today|Add "(historical; Coach Plus prototype now governs)"|
|C19|docs/archive/ai-workspace/organization/MASTER_OBJECTIVE.md:6,22; PROGRESS.md in same folder|"without explicit approval"; Cezar organization plan|Old org plan, no historical banner|Banner "Historical; AGENTS Part 1 governs; Cezar not installed"|
|C20|.ai-org/manifest.json:56 (P); .codex/agents/cpto.toml:4|"legal-privacy"; "ask only protected approvals"|Privacy gate contradicts Part 1 A|Human PR with W9; toml: "ask only what Part 1 C allows"|
|C21|founders/03-decisions.md:9; OPEN_ISSUES I-10|"stars and streaks (rules ban scores)"; "pricing"|Reopens what START_HERE settles (free; no scores) and AGENTS:36 calls old. An agent could build either|Move to decided: free for coaches, no stars/streaks. Keep sign-in, seat hold (START_HERE:48), safety-card contents open|

#### Low
- docs/ai-memory/PRODUCT_BRIEF.md:5 "overdue fees is in progress": stale (BACKLOG ticked). Say built. CODE_MAP.md tab list (Today, Schedule, Feedback, Students, Fees) NOT CHECKED against App.tsx.
- docs/archive/ai-workspace/examples/FOUNDER_RESPONSE_REFERENCE.md:97 approval boundary: already labelled historical; no change needed.
- AGENTS.md:85 "does not instantly update ... no new mandatory gates" first-rollout text: obsolete; delete.
- founders/prototypes/README.md has correct banner. docs/product/coach-plus/START_HERE.md and coach-plus-restyle ACCEPTANCE are consistent. CLAUDE.md fine.
- .claude/settings.json + hooks: quality gate runs `npm run check` against origin/main; no old-baseline instruction. Skill brainstorming wait text is overridden by AGENTS:138-142 and superpowers.md Precedence. .claude/skills vs .agents/skills diff -rq produced no output (identical).

### 3. Broken paths (executed)
- check-doc-links: 413 md files, 692 relative links, 1 broken: docs/archive/ai-workspace/operations/AGENT-DASHBOARD.md -> ../../.github/workflows/ai-org-dashboard.yml (archive; ignore or unlink).
- Backtick scan (active docs; excludes archive, records, checkpoints, skills, consolidation, superpowers, PROGRESS.md): real breaks: AGENTS.md:90. CONSOLIDATED_PRODUCT_ROADMAP.md:89 (docs/BUILD_PROGRESS.md etc., likely source-repo paths). CEZAR_ASSESSMENT.md:21 (.ai/cezar/config.json; INFERRED proposed file). coach-plus-coach-page/ACCEPTANCE.md:44 (tests/component/coach-page.test.tsx missing). AGENTS.md:112 / CLAUDE.md:19 playbooks/ai-pm.md are in the external AI Org repo (not breaks).
- The scan only covers backticked paths with a slash and listed extensions; a basename suffix match counts as found.

### 4. Brief's earlier app findings (P-01, P-02 etc.)
Outside this task; app source NOT CHECKED. DECISIONS_LOG has no entry mentioning a trial seat hold in my search; OPEN_ISSUES I-7 keeps it open while START_HERE.md:48 says no automatic hold unless built and tested.

### 5. Not inspected
- AI Org repo (AGENTS.md, playbooks, reusable workflows agent-worker/ai-loop/agent-resume/contract-lock/protected-paths).
- Actions logs/variables (proxy 403 on variables); UNATTENDED_AGENTS value; branch protection and required checks; secrets; CODEOWNERS (no tracked file found).
- Live artifact/Notion/Drive; Project docs other than the baseline-audit checkpoint.
- Not read in full: PRD.md, PROGRESS.md, docs/archive, records, checkpoints, consolidation, superpowers plans, most feature ACCEPTANCE files, REQUIREMENTS*.md, TRACE, GAP_TABLE (targeted search only), skill bodies, .agents scripts, p0 diff, Python build scripts beyond headers, testing/ workbooks.
