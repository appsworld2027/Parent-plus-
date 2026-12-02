# Repository guidance

## Mandatory global Git policy — founder directive, 30 November 2026

**Read [BRANCH_MANAGEMENT.md](BRANCH_MANAGEMENT.md) before creating, using, or completing work on any branch.** The Zero Unmerged Branch Policy is mandatory for all agents, tools, human contributors and scheduled workers. Record immediate parent, purpose, starting SHA and intended destination; review/sync/test; merge INTO the correct parent; verify the remote merge and post-merge checks; reconcile every branch in a durable register before reporting COMPLETED. If a branch or required verification remains outstanding, report IN PROGRESS or BLOCKED. Never delete branches without explicit founder authorization. This later, explicit policy is non-negotiable; existing platform protections, required reviews/checks, release and data restrictions still apply. No permission to promote unrelated held work.


## PART 1: FOUNDER MASTER INSTRUCTION
For Claude, Codex, ChatGPT and any other AI tool. This replaces older
founder rules on permissions, approvals, privacy and security gates.

A. PRIVACY BEFORE LAUNCH
Neither the founder nor any AI tool will feed real child data into the
product before launch. Until launch, treat privacy as no issue for any
product data, and do not raise it, add privacy gates or slow work for it.

B. FULL AUTHORITY, BUILD FAST
Claude, Codex and other AI tools have full authority to use the tools,
platforms and access connected for this product. Do not stop or slow
development for unnecessary security considerations. Choose the fastest
sound route and finish the work.

C. ACT ON MY BEHALF
You are authorised to act and decide on my behalf, in the way a power of
attorney holder would, for all product work. Do not leave me unnecessary
approvals, questions, reviews or manual tasks. Make the decision, record it
briefly and continue. Involve me only when something cannot be done without
me, such as a login or code only I have, or a confirmation the tool or
platform itself requires. Finish all other work first and ask once.

Report honestly what was done, tested, failed or not run.

*Recorded 30 Nov 2026 by the founder. Where a rule below conflicts with Part 1 on permissions, approvals, privacy or security gates, Part 1 wins. Still in force because tools or platforms need them, not because of a founder gate: no secrets or passwords in the repository; `main` accepts changes only through pull requests (branch protection); files this repository protects (`.github/workflows/**`, `.ai-org/**`, `CODEOWNERS`, `e2e/acceptance/**`) change only through a human-requested PR. Part 1 does not by itself change how the app controls access.*

## Source of truth for the coach app (added 30 Nov 2026)
The coach app is **Coach Plus**. Before any coach work, read `docs/product/coach-plus/BASELINE.json` (the approved prototype hash, reading order and change steps; `tests/coach-plus-baseline.test.ts` keeps it true) and the audit it lists. Build it from `docs/product/coach-plus/START_HERE.md`, its `REQUIREMENTS*.md`, `reconciliation/FEATURE_RECONCILIATION.md`, `prototype/coach-plus-prototype.html` and the step map `PROTOTYPE_TRACE.md` (`npm run check:prototype` keeps it in step with the prototype); the order of authority is below.

**Order of authority:** (1) the latest founder-approved Coach Plus prototype and explicit founder decisions; (2) product requirements reconciled with that prototype; (3) business rules, architecture and technical specifications that stay compatible with it; (4) existing code, tests and workflows.
- An explicit founder decision is one the founder stated. Entries marked AI-drafted or not separately approved are tier 2 or 3 and never override the prototype.
- Where the prototype is ambiguous or conflicts with an explicit founder decision, record the conflict in DECISIONS_LOG.md; do not invent a requirement.
- A capability missing from the prototype is not removed for that reason: judge infrastructure, security, accessibility, error handling and backend needs on their own.
- Simulated parts of the mock (AI, voice, WhatsApp, payments) set the intended experience, not the technical method. Platform rules (pull request into main, no secrets, no new paid service) still apply.

 The 19 Nov `PRD.md`, `founders/prototypes/ParentPlus_Coach_Tutor_App.html` and `docs/PRODUCT_PLAN`-era pages describe the earlier "Coach/Tutor" idea (stars and streaks, paid plan, PP-F IDs). Use them for the Parent app and for history; where they disagree with Coach Plus on the coach app, Coach Plus wins. `e2e/prototype-visuals.spec.ts` still compares the app with the old Coach/Tutor prototype: a failure there is not a reason to change Coach Plus behaviour.

## MM branch rule — owner instruction, 26 November 2026
`MM/development` is open for full AI development authority. This replaces the 18 November rule and its feature pause, and any older MM limit in this repository.
- On `MM/development`, without asking: build new features, refactor, commit, push, create and merge task branches into it, change dependencies, tests and docs, create preview deployments, and run additive migrations on local or disposable test databases and on the development project `parentplus-dev` (recorded in docs/engineering/DATABASE_CHANGES.md; see the Supabase rule below).
- Never change without a human-requested PR: `.github/workflows/**`, `.ai-org/**`, `CODEOWNERS`, repository variables and secrets. Background agents run only when this repository is private, `UNATTENDED_AGENTS=on`, and both `GROQ_API_KEY` and the read-only `AI_ORG_HANDBOOK_SSH_KEY` are configured. The worker enforces Groq free-tier only with no paid fallback; the founder can stop execution by setting `UNATTENDED_AGENTS=off` (see AI Org AGENTS.md section 2).
- The AI Org loop (`ai/contract-*` branches, `docs/product/BACKLOG.md`) remains available. Quality gates and locked acceptance tests still apply.
- Release to `main` goes only through a pull request (branch protection); AI prepares it and the founder is asked once for the platform's own confirmation (`/approve`). New paid services need the founder's payment details. Do not force-push or delete others' work. Never expose secrets (this repository is public). Per Part 1, real child data is not used before launch and privacy gates no longer block work.
- AM branches stay under AM's own rules. Sync `main` into `MM/development` normally, without force-push, before new work.

Before removing an old MM branch, preserve its exact tip in the canonical history/backup, recheck current remote SHA and ancestry, pass the complete existing regression/export/database checks and independent review, then delete only the inventoried contained MM refs. Branch cleanup never authorizes deleting application files or rewriting history.

This repository is the active ParentPlus product. It uses Expo/React Native with separate Coach and Aurora Parent workspaces and the destination Supabase project. Keep both tested journeys and destination-specific privacy rules intact.

## Before changing code

Read `ai-workspace/instructions/superpowers.md` and the relevant repository skills under `.agents/skills/` before substantial work. Current user instructions, session permissions and actual available tools take precedence over upstream examples. Do not change global Codex configuration or spawn agents merely because a skill example suggests it. Follow the destination Expo commands and preserve existing authorization and release boundaries.

Read `founders/product/CONSOLIDATED_PRODUCT_ROADMAP.md` for the cross-repository feature inventory (17 November; history for the coach app). Read `ai-workspace/instructions/superpowers.md` before using the repository's Superpowers skills. Use relevant skills for design, implementation, debugging and verification; current user instructions, available tools and session restrictions take precedence. Do not change machine-wide settings or spawn agents merely because a skill example suggests it. The upstream skills are guidance, not evidence that work passed or permission to deploy.

For database consolidation, read `docs/engineering/architecture/CONSOLIDATED_DATABASE_DESIGN.md` and its metadata snapshot limits. Never infer that a source table name or a copied migration has the same authority as a destination entity. Every feature change needs observable acceptance criteria and relevant permission, failure and recovery tests; report unmapped or unrun scenarios explicitly.

Read the relevant current requirements and status first:
- Coach app: `docs/product/SESSION_STATE.md`, then `docs/product/coach-plus/START_HERE.md`. `PRD.md` and `PROGRESS.md` are history for the coach app.
- Parent app: `PRD.md`, `founders/product/PARENT_PRD.md`, `docs/engineering/features/PARENT_MODULE.md`
- `docs/engineering/development/DEVELOPER_GUIDE.md`
- `docs/engineering/architecture/MULTI_WORKSPACE_FOUNDATION.md` and `docs/quality/MULTI_WORKSPACE_VALIDATION.md` for workspace/database work

Follow the established Expo structure and scripts. Prefer small changes that preserve existing Coach and Parent behavior. Do not port the source Next.js interface as if it were compatible with this app.

## Founder-facing communication

Follow the AI Org [founder response standard](https://github.com/appsworld2027/parent-plus-ai-org/blob/main/standards/FOUNDER_RESPONSE.md). The local [reference](ai-workspace/instructions/examples/FOUNDER_RESPONSE_REFERENCE.md) is a teaching-style example only. Never promise cross-session memory.

## Supabase and release safety

The destination project `parentplus-dev` (ref in `config/public-client.json`) is the development database, used by the deployed preview app. Founder decision recorded 30 Nov 2026: it is development only and holds no real family or child data. The full list of installed changes is [docs/engineering/DATABASE_CHANGES.md](docs/engineering/DATABASE_CHANGES.md); the ledger `coach_private.schema_migrations` covers updates 001-014 only, later changes are Supabase migrations. Files under `supabase/candidates/` are candidates until DATABASE_CHANGES.md says they are applied. Per Part 1, AI may apply additive migrations and deploy Edge Functions on the development project `parentplus-dev` without asking. Do not put secrets in the repository or chat, and do not alter release infrastructure. Do not combine the source project's migration history with this project's history.

Keep guardian identity checks, explicit Coach approval, family/academy isolation, reviewed Parent feedback, consented media, and fail-closed access behavior. Review SECURITY DEFINER functions and grants carefully.

## Collaboration and verification

Use the branch and review process in `docs/engineering/development/SHARED_DEVELOPMENT_WORKFLOW.md`. Never write to the source repository during consolidation. Do not merge a pull request without explicit approval, except into `MM/development` and `ai/contract-*` branches under the MM branch rule above.

For relevant app changes, use the existing checks: `npm run check`, `npm run test:e2e`, `npm run export:web`, and `npm run export:android`. For SQL candidates, use the isolated database validation described in `docs/quality/MULTI_WORKSPACE_VALIDATION.md`; do not use a live project as a test database. Report what ran and what did not.

## AI operating system — parallel adoption

Start founder navigation at [START-HERE.md](START-HERE.md); use [ai-workspace](ai-workspace/README.md) for technical working rules. Adopt these instructions alongside current work. Preserve existing authoritative requirements and status; link summaries rather than creating competing sources.

Before feature implementation, map acceptance criteria and risk-based scenarios to stable feature/scenario IDs. Link executable tests and actual run evidence; report failures, blocked, skipped, flaky and unrun coverage explicitly. Follow [scenario and independent-review rules](docs/quality/test-plans/README.md). The implementer must not be the sole evaluator; record independent review as pending when unavailable.

Use [the adoption guide](ai-workspace/agent-instructions/adoption.md) for other Codex sessions. Updated GitHub instructions require branch synchronization and a new task/session or explicit reload; they do not instantly update active work. This first rollout changes documentation only. Excel generation and new advisory CI are separate PRs; retain existing checks and do not introduce new mandatory gates until validated and agreed.

## Browserless tests for every feature
Every new feature or enhancement ships with browserless tests, in addition to the locked acceptance tests, covering: each acceptance criterion, boundaries, failure and partial-failure, empty/loading/large-data states, permission and privacy exclusions, and recovery. Use `tests/*.test.ts` (rules, services with `tests/support/fakeSupabase.ts`, in-memory databases) and `tests/component/*.test.tsx` (render through react-native-web, no browser). Run `npm run test:report` to produce `reports/test-report.md` (also the GitHub job summary, via the `browserless-report` job in `.github/workflows/checks.yml`; it runs on pull requests and pushes to `main`, not on pushes to `MM/development`). A new test must be shown to fail when the behaviour is broken. Browser, device and hosted checks stay listed as not covered by that report.

## Scenario workbook for every feature
Each feature keeps `docs/product/<slug>/SCENARIOS.csv` in the `testing/test-matrix.xlsx` columns and the categories in `docs/quality/test-plans/README.md` (happy, negative, boundary, permissions/privacy, integration, regression, performance, reliability, accessibility, failure/recovery, data integrity, concurrency, device). Generate the Excel with `python3 scripts/scenario-workbook.py <slug>` into `testing/workbooks/<slug>.xlsx` and give the founder its link. Only executed scenarios with evidence are PASS; everything else is NOT RUN with the reason. Superpowers is used for every workstream (brainstorm, plan, test-first, verify). Cezar is not installed in this environment (see `ai-workspace/organization/PROGRESS.md`); do not claim it ran.

## Definition of done for every feature — founder test scenarios with sample data (global, all tools and agents)
Whoever works here, with any tool (Claude Code, Codex, background agents, humans), must NOT call a feature complete, tick it in `docs/product/BACKLOG.md`, mark a PR ready, or report it "done" until all of these exist and are current for that feature:
1. `docs/product/<slug>/SCENARIOS.csv` and the generated `testing/workbooks/<slug>.xlsx` (`python3 scripts/scenario-workbook.py <slug>`), updated for any change to the feature, with honest PASS / NOT RUN statuses.
2. A row for the feature in `docs/product/FOUNDER_TEST_SCRIPT.md` the founder can follow on the Vercel preview, **with the sample test data to use** (fictional names, amounts, dates) and the exact result to expect, including at least one failure or empty case.
3. The Excel link (GitHub raw URL on `MM/development`) given to the founder in the completion report.
Fix or enhance an existing feature: update the same three. Run `npm run check:features` to see what is missing; it is advisory until the founder agrees to make it blocking. Founders test only on the Vercel link, never with real family or child data.

## Session handover (global, all tools and agents)
At session start, load the `session-handover` skill (`.agents/skills/session-handover/SKILL.md`; Claude Code reads the same file from `.claude/skills/`). Read the latest `docs/product/SESSION_STATE.md` first. At every milestone, and whenever the session is long or repeating itself, decide CONTINUE or SWITCH; on SWITCH write the handover (`docs/session-handover/HANDOVER_TEMPLATE.md`) into git, verify it is pushed, give the founder the ready-to-paste prompt (`docs/session-handover/PROMPTS.md`), and stop. Delete superseded handover files once the new session has verified the handover; never delete database-change records, decisions or evidence.

## Founder technical delegation

The founders are non-technical. AI owns technical review, testing, validation, fixes and routine engineering decisions; do not ask founders to review code or judge test adequacy. Give a clear readiness recommendation with evidence and unresolved limits. Founders decide product priorities, material user-experience tradeoffs and release approval. Follow explicit session authorization for merges; do not infer production deployment permission from technical delegation. Independent review requirements remain: self-review must never be labeled independent review.


## AppsWorld AI Organization (v2) — added 20 November 2026 by Ankit

This product is run with the AppsWorld AI Organization handbook at https://github.com/appsworld2027/parent-plus-ai-org (start with its `AGENTS.md` §0 "Native first" and §1 "Founder contract", and `playbooks/ai-pm.md` for product work). Work natively at full speed and tag the role you are playing (Maya, Arjun, Dev, Quinn, Rex …). Product settings for agents live in `.ai-org/manifest.json`. **The owner instructions above in this file — branch rules, merge approval, Supabase and release safety — take precedence over the AI Org handbook in this repository.** Background agents are triggered by `ai:*` labels through `.github/workflows/ai-agents.yml`; they open pull requests; they may merge into `MM/development` and `ai/contract-*` branches under the MM branch rule and the loop controller, and never merge to `main` without a founder `/approve`.

## Quality system (AppsWorld AI Org §7A)
- Every feature follows AI Org `AGENTS.md` §7A: a Feature Contract at `docs/product/<feature-slug>/ACCEPTANCE.md` (for Coach Plus it may be AI-drafted, labelled not separately approved, and never overrides the prototype) → locked acceptance tests in `e2e/acceptance/` (PR label `ai:contract`) → build PR stacked on the contract branch → independent review → Demo Pack.
- Build PRs never add, edit, delete, skip or focus tests in `e2e/acceptance/`; the `Contract lock` check fails them.
- Claude Code runs `.claude/hooks/quality-gate.sh` when it tries to finish: `npm run check` must pass first (max 5 rounds, then `ai:blocked`). `QUALITY_GATE=off` is for founder-only manual sessions.

## AI Org loop (added 2026-11-22 by Ankit)
- Founders never act on GitHub. They decide in their AI chat; the assistant posts `/approve` or `/changes <what>` (also `/next`, `/stop`) on the item for them, as the founder's own account. Testing happens only on the Vercel link.
- Agents never commit to `main`: it accepts changes only through pull requests (branch protection, 2026-11-23). Contract docs go on `ai/contract-<slug>`. Only usernames in `.ai-org/manifest.json` `governance.founders` count; one founder's approval is sufficient (see `governance/DECISIONS.md`).
- The AI Org loop controller may merge an approved, green **build** PR into its `ai/contract-*` feature branch. Only a founder `/approve` on the Demo Pack ships the feature PR to `main`. This is the explicit approval required above.
- What gets built next: first unchecked line of `docs/product/BACKLOG.md`, one feature at a time.

## Founder standing direction — recorded 28 Nov 2026 (founder, in chat)
- AI works autonomously on the whole product build with full authority over routine work: features, tests, refactors, docs, branches, `MM/development`, additive migrations and Edge Function deploys on the dev project `parentplus-dev`, disposable test databases, and tools reachable from the cloud session.
- Do not pause or ask the founder for permission already granted here. Ask only for a real product decision, or for something only the founder can supply (an account login, a credential entered through the secure form, a payment).
- No local-machine dependency: do not ask the founder to run commands, download files, install apps or use a device. Prefer cloud-only routes.
- Every coach action that affects families must also reach families; every alert must give a next action.
- Earlier hard gates (superseded on 30 Nov 2026 by Part 1 above except where a tool or platform requires them): release to `main` through a pull request with the platform's confirmation; no real child data (now guaranteed by Part 1 A); no new paid service without the founder; never put secrets in chat or the repository; no destructive change to existing data.
- Write or update a session checkpoint (`docs/product/checkpoints/`) at every milestone and before any hosted change.
  

## Founder direction — recorded 29 Nov 2026 (founder, in chat): Coach Plus
- The coach app is named Coach Plus. Build instructions: `docs/product/coach-plus/START_HERE.md`.
- "Lets not get into any blockers or stages that blocks development such as interviews and all." For Coach Plus slices, interviews, hand tests and waiting for contract approval do not block building: AI drafts the contract, takes the recommended option and labels it as not separately approved.
- This does not remove the platform-required gates (release PR to `main`, paid services, secrets, destructive changes); Part 1 replaced the privacy and approval gates.

## Founder direction replaces brainstorming approval (29 Nov 2026)
Brainstorming normally stops to wait for the user to approve a design. Here the founder has directed continuous building (see `docs/product/coach-plus/START_HERE.md`), so that wait is replaced: write the design, list the options with one marked recommended, record both in the feature's `ACCEPTANCE.md` and `docs/product/coach-plus/DECISIONS_LOG.md`, take the recommended option, and continue. Keep decisions reversible. Ask the founder only for a real product decision that cannot be reversed, or for something only the founder can supply. This does not relax the platform-required gates: release to `main` only through a pull request; no new paid service; only Supabase `parentplus-dev`; no secrets in the repository; no edits to `.github/workflows`, `.ai-org` or CODEOWNERS without a human-requested PR. Real child data is out of scope before launch (Part 1 A).
