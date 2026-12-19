# Documentation index and reading sequences (the only index)

Rules live in [AGENTS.md](../AGENTS.md). This file says **which document to read, when**. Load only the sequence for your task; do not read the whole repository. Authority level = item number in AGENTS.md section 2 (1 platform, 2 founder directive/decision, 3 AGENTS.md, 4 current requirements, 5 feature spec/engineering guide, 6 history). Roles: PM, EL (engineering lead/agent), DEV, DB, INT, UX, QA, SEC.

## Reading sequences
Always first (every task): AGENTS.md → [SESSION_STATE.md](product/SESSION_STATE.md). Then:
| Task | Read, in order (stop when you have what you need) |
|---|---|
| New session onboarding / session recovery | AGENTS.md → SESSION_STATE.md → verify against `git log`, `gh api repos/appsworld2027/Parent-plus-/pulls`, `git status` → the handover or wave named in SESSION_STATE "Next action" → [HANDOVER_TEMPLATE](session-handover/HANDOVER_TEMPLATE.md) only if you must write one. |
| Product development / Coach feature | AGENTS.md section 4 → [00-OPERATING-BRIEF](product/coach-build/00-OPERATING-BRIEF.md) → [coach-build README](product/coach-build/README.md) → [FEATURE_MAP](product/coach-build/FEATURE_MAP.md) rows for the feature → the one `wave-N-*.md` → [PRD_STATUS_MAP](product/PRD_STATUS_MAP.md) row. |
| Feature implementation (any app) | The product sequence above, then the feature folder `product/<slug>/ACCEPTANCE.md` and `SCENARIOS.csv`, [test-plans README](quality/test-plans/README.md), AGENTS.md C1; `scripts/scenario-workbook.py`; [FOUNDER_TEST_SCRIPT](product/FOUNDER_TEST_SCRIPT.md) row. |
| Bug fixing | AGENTS.md C10 → [OPEN_ISSUES](product/OPEN_ISSUES.md) and [TECH_DEBT](product/TECH_DEBT.md) (check it is not parked) → the feature's ACCEPTANCE.md → [TEST_KNOWLEDGE](ai-memory/TEST_KNOWLEDGE.md) for fixture traps. |
| Database modification | AGENTS.md C2 and C9 → [DATABASE_CHANGES](engineering/DATABASE_CHANGES.md) → [MULTI_WORKSPACE_FOUNDATION](engineering/architecture/MULTI_WORKSPACE_FOUNDATION.md) → [MULTI_WORKSPACE_VALIDATION](quality/MULTI_WORKSPACE_VALIDATION.md) → [LOCAL_SUPABASE_TESTING](quality/LOCAL_SUPABASE_TESTING.md) → `supabase/candidates/README.md` → [hosted-state](product/coach-build/hosted-state.md) (snapshot; confirm with the hosted migration list). |
| Integration development (Edge Functions, push, UPI, transcription) | Wave file for the feature → the typed contracts folder (src/contracts, created in wave 1) → [voice-feedback plan](superpowers/plans/2026-12-04-coach-home-tutor-voice-feedback.md) / [design spec](superpowers/specs/2026-12-04-coach-home-tutor-design.md) → [provider-memo](product/coach-build/provider-memo.md) (parked, DEBT-17) → AGENTS.md C2, C9. |
| UI/UX development | AGENTS.md C4 and section 4 → v4 prototype and [11-prototype-v4-guide](product/coach-plus-pm-pack/11-prototype-v4-guide.md) → [V4_DELTA](product/coach-build/V4_DELTA.md) → v3 [PROTOTYPE_TRACE](product/coach-plus/PROTOTYPE_TRACE.md) only for locked-test labels → [PROTOTYPE_VISUAL_REFERENCE](engineering/design/PROTOTYPE_VISUAL_REFERENCE.md) (Parent/Aurora tokens). |
| Automated testing (unit, component, database) | AGENTS.md A9, C1 → [test-plans README](quality/test-plans/README.md) → [TEST_KNOWLEDGE](ai-memory/TEST_KNOWLEDGE.md) → `tests/support/`. |
| Any QA or testing task (any AI tool) | [QA channel](../qa/ai-qa/README.md) section 0 (tool row, preconditions, principles) → paste prompt `qa/ai-qa/templates/QA_AGENT_PROMPT.md` → then the row below. |
| Browser and end-to-end testing | [test-pack README](../testing/test-pack/README.md) (Vercel-first, screenshots, fictional data) → [QA-BLOCKER-REGISTER](../testing/QA-BLOCKER-REGISTER.md) → `qa/lab/README.md` → AGENTS.md C3 (locked `e2e/acceptance/`). |
| Deployment / hosted steps | AGENTS.md A6, C8 → [hosted-state](product/coach-build/hosted-state.md) → [DATABASE_CHANGES](engineering/DATABASE_CHANGES.md) → [V4-ROADMAP gates](product/coach-build/V4-ROADMAP-WITH-GATES.md). Release to `main` is a founder `/approve` on a PR, never an AI step. |
| Product audit / status question | [PRD_STATUS_MAP](product/PRD_STATUS_MAP.md) → [V4_DELTA](product/coach-build/V4_DELTA.md) → [QA-BLOCKER-REGISTER](../testing/QA-BLOCKER-REGISTER.md) → latest run folder under `testing/`. |
| GitHub repository management | [BRANCH_MANAGEMENT](../BRANCH_MANAGEMENT.md) → [BRANCH_REGISTER](product/coach-build/BRANCH_REGISTER.md) → [SHARED_DEVELOPMENT_WORKFLOW](engineering/development/SHARED_DEVELOPMENT_WORKFLOW.md) → `.github/pull_request_template.md`. |
| Repository layout (what each folder is, what breaks if removed) | [REPO_MAP](engineering/REPO_MAP.md) → `testing/INDEX.md` for test material. |
| Orchestrating the build | AGENTS.md C11 and A14 → SESSION_STATE.md (sessions, branches, gate register) → [V4-ROADMAP-WITH-GATES](product/coach-build/V4-ROADMAP-WITH-GATES.md) → [BRANCH_REGISTER](product/coach-build/BRANCH_REGISTER.md) → [PROMPT-FOR-CLAUDE-CODE](product/coach-build/PROMPT-FOR-CLAUDE-CODE.md) (original build prompt). |
| Documentation change | This file → AGENTS.md A12 → `npm run check:docs`; record moves in [docs-rearrangement-moves.csv](archive/records/docs-rearrangement-moves.csv). |

## Active documents
The register of every document (purpose, authority, status, owner, last updated, used by, related, superseded) is [MASTER_INDEX.md](MASTER_INDEX.md). Check it before creating a document. Two masters answer "what is the product" and "how is it tested": [product/PRODUCT_MASTER.md](product/PRODUCT_MASTER.md) and [quality/QA_MASTER.md](quality/QA_MASTER.md) (QA operating instructions: [../qa/ai-qa/README.md](../qa/ai-qa/README.md)). Directory areas, for the docs checker: `product/`, `engineering/`, `quality/`, `ai-memory/`, `session-handover/`, `superpowers/`, `records/` (move log, change log, consolidation report) and `archive/` (superseded, never current).

## Skills sync rule
`.agents/skills/` is the source and `.claude/skills/` the copy; after a change run `cp -r .agents/skills/. .claude/skills/` (SP-01 in `npm run check` enforces equality). Details in [ai-workspace/README.md](../ai-workspace/README.md).

## Keeping this index true
`npm run check:docs` fails when a linked path here does not exist, a markdown link in an active document is broken, a mandatory file is missing, or a retired path is still referenced. Add a row here when you add a document; move a row to the archive line when you retire one. There is no other index.
