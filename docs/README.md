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
| Path | Purpose | Auth | Read when | Roles | Req. |
|---|---|---|---|---|---|
| [AGENTS.md](../AGENTS.md) | The framework: rules, authority, lifecycle, directives | 3 | Every task | all | Always |
| [CLAUDE.md](../CLAUDE.md) | Claude Code pointer + hooks/skills notes | 3 | Claude Code start (auto) | all | Always |
| [BRANCH_MANAGEMENT.md](../BRANCH_MANAGEMENT.md) | Branch, merge, retirement, register policy | 2/3 | Before any branch; before reporting complete | all | Always |
| [START-HERE.md](../START-HERE.md) | Founder navigation | 5 | Founder asks | PM | Reference |
| [README.md](../README.md) | Repository overview | 5 | Setup | DEV | Reference |
| [PRD.md](../PRD.md) | Product requirements (Parent; Coach addendum 3 Dec and 6A) | 4 | Product work | PM, DEV | Cond. |
| [PROGRESS.md](../PROGRESS.md), [founders/product/](../founders/product/) history files | History for Coach (kept because `BASELINE.json` pins them) | 6 | Never for requirements | – | History |
| [product/SESSION_STATE.md](product/SESSION_STATE.md) | The one live project record: state, decisions, branches/PRs, next action | 2/5 | Every task; updated every milestone | all | Always |
| [product/checkpoints/](product/checkpoints/) | Only: 4 Dec handover, v4 V0 audit, QA recovery evidence; future wave reports | 5 | When SESSION_STATE names one | PM, QA | Cond. |
| [product/coach-build/](product/coach-build/) | Current Coach plan: brief, waves, roadmap/gates, branch register, feature map | 4 | Coach work | all | Cond. |
| [product/coach-v4plus/](product/coach-v4plus/README.md) | Coach Plus V4+ personalised coaching space: PRD, roadmap and gates, 173 module requirements, [requirements register](product/coach-v4plus/REQUIREMENTS-REGISTER.csv) (status per ID, enforced by `npm run check:v4plus-register`), expertise packs, decisions (root branch `v4plus/development`) | 4 | V4+ work | all | Cond. |
| [engineering/coach-v4plus/](engineering/coach-v4plus/ARCHITECTURE.md) | V4+ architecture (modular monolith, Dynamic Experience Engine, Curriculum Engine), 32-module capability map, [module contracts](engineering/coach-v4plus/MODULE-CONTRACTS.md) (interfaces, events, RPCs, pipelines, data ownership), [AI build loop](engineering/coach-v4plus/AI-BUILD-LOOP.md) (module assignment brief and V4+ reading order), [scalability and performance](engineering/coach-v4plus/ARCHITECTURE.md#17-scalability-and-performance) (targets, limits, indexes, jobs; `tests/v4plus/perf-budget.test.ts`), the wave build plan Claude Code executes | 5 | V4+ build | EL, DEV | Cond. |
| [product/PRD_STATUS_MAP.md](product/PRD_STATUS_MAP.md) | Per-sub-feature status with evidence | 4 | Status, audit, before marking built | PM, QA | Cond. |
| [product/home-tutor/FEATURES.md](product/home-tutor/FEATURES.md) | 3 Dec home-tutor scope decisions | 2/4 | Coach scope | PM | Cond. |
| [product/coach-plus-pm-pack/](product/coach-plus-pm-pack/) | PM pack and v4 prototype (draft for founder review) | 4 | UI and PRD extension | PM, UX | Cond. |
| [product/coach-plus/](product/coach-plus/) | v3 baseline: BASELINE.json, START_HERE, trace, requirements, decisions log, prototype, reconciliation (history except baseline guards) | 4/6 | Locked-test labels, baseline checks | EL, QA | Cond. |
| [product/BACKLOG.md](product/BACKLOG.md) | History: ticked Coach Plus slice list; feeds `check:features`; not a queue | 6 | Never to choose work | – | History |
| [product/BUILD_PLAN.md](product/BUILD_PLAN.md) | 4 Dec wave plan; order superseded by V4 roadmap | 5 | Task detail only | EL | Reference |
| [product/OPEN_ISSUES.md](product/OPEN_ISSUES.md), [TECH_DEBT.md](product/TECH_DEBT.md) | Input lists; DEBT-17/18/19 parked | 5 | Bug fixing, planning | PM, EL | Cond. |
| [quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md](quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md) | Permanent QA blockers (PQB ids), guards, exit conditions; extends testing/QA-BLOCKER-REGISTER.md | 5 | QA planning, any blocked test | QA | Cond. |
| [product/FOUNDER_TEST_SCRIPT.md](product/FOUNDER_TEST_SCRIPT.md) | Founder test rows with sample data | 5 | Feature done | PM, QA | Cond. |
| `product/<slug>/` (about 85 folders) | Feature contract `ACCEPTANCE.md`, `SCENARIOS.csv`, `TEST_DATA.csv`, contract changes | 5 | The feature you touch | DEV, QA | Cond. |
| [superpowers/](superpowers/) | 4 Dec voice-feedback plan and home-tutor design spec | 4 | Voice/Coach work | DEV, INT | Cond. |
| [engineering/DATABASE_CHANGES.md](engineering/DATABASE_CHANGES.md) | Applied database changes on `parentplus-dev` | 5 | Any DB work | DB | Cond. |
| [engineering/architecture/](engineering/architecture/) | Architecture, multi-workspace contract, DB design (partly Nov-era) | 5 | Architecture/DB | EL, DB | Reference |
| [engineering/features/](engineering/features/), [design/](engineering/design/), [specs/](archive/engineering/specs) | Per-feature engineering notes, visual tokens, one design spec | 5 | Parent module, UI | DEV, UX | Reference |
| [engineering/development/SHARED_DEVELOPMENT_WORKFLOW.md](engineering/development/SHARED_DEVELOPMENT_WORKFLOW.md) | PR/verification workflow | 5 | PR work | EL | Reference |
| [quality/test-plans/README.md](quality/test-plans/README.md) | Scenario ID, category and status vocabulary | 3/5 | Any testing | QA, DEV | Always when testing |
| [quality/MULTI_WORKSPACE_VALIDATION.md](quality/MULTI_WORKSPACE_VALIDATION.md), [LOCAL_SUPABASE_TESTING.md](quality/LOCAL_SUPABASE_TESTING.md), [ISSUES.md](quality/ISSUES.md) | DB gates, local Supabase setup, issue record (Nov) | 5/6 | DB, QA | DB, QA | Cond. |
| [../testing/](../testing/) | Test pack (2,358 scenarios), workbooks, QA blocker register, run evidence, v4 register | 5/6 | Browser/e2e/audit | QA | Cond. |
| [ai-memory/](ai-memory/) | AI Org memory pack: brief, code map, test knowledge, lessons | 5 | Fixtures, orientation | all | Reference |
| [session-handover/](session-handover/) | Handover template; prompts and interface onboarding | 3/5 | Switch, new interface | all | Cond. |
| [../governance/DECISIONS.md](../governance/DECISIONS.md) | Founder decision log (product, branch, platform) | 2 | Conflict, new decision | PM | Cond. |
| [../founders/](../founders/) | Founder pages 01 to 03, PARENT_PRD, prototypes (Aurora current; Coach/Tutor obsolete) | 4/5 | Parent app | PM, UX | Cond. |
| [../ai-workspace/README.md](../ai-workspace/README.md) | Skills install and sync rule; pilot sandbox | 5 | Skill change | EL | Reference |
| [../.ai-org/](../.ai-org/) | AI Org adapter manifest (protected) | 1 | Never edit without founder PR | – | Protected |
| [archive/](archive/) | Superseded or stale documents and pre-5-Dec checkpoints; never current | 6 | Only to recover history | – | History |
| [records/](archive/records) | Move log, dated QA evidence | 6 | Tracing a move | – | History |

## Skills sync rule
`.agents/skills/` is the source and `.claude/skills/` the copy; after a change run `cp -r .agents/skills/. .claude/skills/` (SP-01 in `npm run check` enforces equality). Details in [ai-workspace/README.md](../ai-workspace/README.md).

## Keeping this index true
`npm run check:docs` fails when a linked path here does not exist, a markdown link in an active document is broken, a mandatory file is missing, or a retired path is still referenced. Add a row here when you add a document; move a row to the archive line when you retire one. There is no other index.
