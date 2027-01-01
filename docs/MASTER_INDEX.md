# Master index: every document, its authority, status and owner (the one register)

Status: **APPROVED**. Owner: Project Manager role. Updated 19 Dec 2026 (documentation consolidation, [records/DOCS_CONSOLIDATION_REPORT.md](records/DOCS_CONSOLIDATION_REPORT.md)). **Which document to read for which task** is [README.md](README.md) (reading sequences); **what exists, how authoritative it is and what replaced what** is this file. Rules live in [../AGENTS.md](../AGENTS.md). Product master: [product/PRODUCT_MASTER.md](product/PRODUCT_MASTER.md). QA master: [quality/QA_MASTER.md](quality/QA_MASTER.md).

**Rule for every human and AI agent: check this file before creating a document.** If a row serves the same purpose, update that document instead of creating another. If you move, supersede or archive a document, change its row here in the same change and run `npm run check:docs` (it must report 0 problems).

## Lifecycle (AGENTS.md A12)
| Status | Meaning | Allowed use |
|---|---|---|
| DRAFT | Written, not yet reviewed | Do not build from it without saying so |
| IN REVIEW | Under independent or founder review | Provisional |
| APPROVED | In force (contracts the AI drafted and the founder did not separately approve are APPROVED with the label "AI-drafted", AGENTS.md section 5 C1, 29 Nov directive) | Current requirement or reference |
| SUPERSEDED | Replaced; the row names the replacement and the file carries a banner naming it | History only; never a requirement |
| ARCHIVED | Moved under `docs/archive/` or `testing/archive/`; kept for history and evidence | Never current instructions |

Authority level is the item number in AGENTS.md section 2 (1 platform, 2 founder directive or decision, 3 AGENTS.md rules, 4 current requirements and approved prototypes, 5 feature specs and engineering guides, 6 history). **Version rules:** one authoritative document per subject; use Git history for routine versions; never create `_V2`, `_Final`, `_new` or `copy` files (`npm run check:docs` fails on them in active folders); product-version names such as `v3`, `v4`, `V4+` are product names, not file versions. A superseded document keeps its content (or is moved to the archive) and states what replaces it. Important decisions keep their origin: record them in `governance/DECISIONS.md` (founder) or the feature's decision log, not in prose that can be overwritten.

## Authoritative documents

### A. Governance and entry points
| Document | Purpose | Authority | Status | Owner | Last updated | Used by | Related | Supersedes |
|---|---|---|---|---|---|---|---|---|
| `AGENTS.md` | The one framework: rules A1-A15, authority order, lifecycle, founder directives | 3 | APPROVED | Engineering Lead | 2026-12-19 | Every AI tool and human | docs/README.md, CLAUDE.md, governance/DECISIONS.md | Pre-5 Dec rule text (Git history) |
| `CLAUDE.md` | Claude Code entry: imports AGENTS.md, lists skills and hooks | 3 | APPROVED | Engineering Lead | 2026-12-05 | Claude Code (auto-loaded) | AGENTS.md | - |
| `BRANCH_MANAGEMENT.md` | Branch, merge, retirement and register policy (Zero Unmerged Branch) | 2/3 | APPROVED | Engineering Lead | 2026-12-05 | Before any branch; before reporting complete | docs/product/coach-build/BRANCH_REGISTER.md | - |
| `docs/README.md` | Reading sequences: which documents to read for which task | 3 | APPROVED | Project Manager | 2026-12-19 | Every task (after AGENTS.md and SESSION_STATE.md) | docs/MASTER_INDEX.md | - |
| `docs/MASTER_INDEX.md` | This file: every document, its authority, status, owner and replacement | 3 | APPROVED | Project Manager | 2026-12-19 | Before creating or moving any document | docs/README.md | The "Active documents" table of docs/README.md |
| `governance/DECISIONS.md` | Founder decision log (product, branch, platform) | 2 | APPROVED | Product Manager | 2026-12-16 | Conflicts, new decisions | AGENTS.md section 8 | - |
| `docs/product/SESSION_STATE.md` | The one live project record: state, decisions, branches, PRs, next action | 2/5 | APPROVED (edited in place) | Project Manager | 2026-12-18 | Every task | docs/session-handover/HANDOVER_TEMPLATE.md | Per-session status files (archived) |
| `START-HERE.md` | Founder landing page | 5 | APPROVED | Product Manager | 2026-12-05 | Founders | docs/README.md | - |
| `README.md` | Repository front page and branch rule | 5 | APPROVED | Engineering Lead | 2026-12-05 | Setup, GitHub visitors | AGENTS.md | - |

### B. Product (master: docs/product/PRODUCT_MASTER.md)
| `docs/product/PRODUCT_MASTER.md` | Product direction on one page and the subject map to every owning document; conflict register | 3/4 | APPROVED (map) | Product Manager | 2026-12-19 | Any product or feature work, first | This index, QA_MASTER.md | - |
| `docs/product/coach-v6/README.md` | **The authorised Coach Plus product (V6)**: product and design specification, 63 screens, decisions, locked prototype, reference pictures | 2 | APPROVED (founder directive 23 Dec 2026; prototype V6.6 locked 28 Dec 2026, on branch v6.6/development) | Product Manager | 2026-12-28 | All Coach Plus product, UI and build work, first | TRACE.csv, prototype/LOCK.json, scripts/build-v6-reference.mjs | Prototypes v3, v4, V4+, V5.1; coach-build, coach-v4plus, coach-plus-pm-pack, home-tutor and onboarding-v2 product decisions |
| `docs/product/coach-v6/07-V6.4-CHANGES.md` | V6.2 to V6.4 (built): screens, rules, gaps, what the app had, backend and database, next steps, founder comments; rulings in 05-DECISIONS section 22 | 2/4 | APPROVED (founder directive 25 Dec 2026); V6.4 is built and is history since V6.5 | Product Manager | 2026-12-25 | Any V6 build work after README.md | docs/product/coach-v6/README.md, prototype/LOCK.json | - |
| `docs/product/coach-v6/08-BACKLOG.md` | **V6 status by feature and the one backlog** of open work, faults and what real families need | 4 | APPROVED (kept current; founder, 25 Dec 2026) | Project Manager | 2026-12-25 | Picking the next V6 work; founder status | testing/QA_SESSION_STATE.md, docs/product/coach-v6/LANES.md | - |
| `docs/product/coach-v6/11-V6.7-CHANGES.md` | **On hold:** the running list of every change and founder decision after V6.6: Record asks first, tips before, during and after class, plan notes, fold away; rules, app, database, acceptance | 2/4 | DRAFT, on hold (founder, 30 Dec 2026: build once he says start) | Product Manager | 2026-12-30 | Only after the founder's "start" | docs/product/coach-v6/README.md, prototype/next/NEXT.json | - |
| `docs/product/coach-v6/10-V6.6-CHANGES.md` | **Current V6 work:** V6.6 (final prototype): recording, class review, memory of class, activity and child, my teaching, picture for parents; rules, flows, backend and database, order of work, orchestrator prompt | 2/4 | APPROVED (founder directive 28 Dec 2026) | Product Manager | 2026-12-28 | Any V6 build work after README.md, on branch v6.6/development | docs/product/coach-v6/README.md, prototype/LOCK.json, testing/v6/not-yet-v66.json | - |
| `docs/product/coach-v6/09-V6.5-CHANGES.md` | V6.5 (built): screens, rules, functional flows, backend and database, order of work; V6.4 summary | 2/4 | APPROVED (founder directive 26 Dec 2026) | Product Manager | 2026-12-26 | Any V6 build work after README.md | docs/product/coach-v6/README.md, prototype/LOCK.json | - |
| `docs/product/coach-v6/06-CONTENT-LIBRARY.md` | Content library: all app wording, themes, pictures; storage; how founders pick | 2/4 | APPROVED (direction); founders edit wording in /admin | Product Manager | 2026-12-23 | Any wording, theme or picture change | src/library, scripts/check-library.mjs | src/identity copy and headline files once W1 connects it |
| `docs/product/coach-v6/04-BUILD-PLAN.md` | V6 waves, gates, branches, locks against drift, start prompt | 2/4 | APPROVED | Engineering Lead | 2026-12-23 | V6 build | docs/product/coach-v6/TRACE.csv, scripts/check-v6.mjs | V4-ROADMAP-WITH-GATES.md, coach-v4plus BUILD-PLAN |
| `docs/product/coach-v6/W0-AUDIT.md` | W0 reuse audit: what existed to build V6 from (snapshot of the morning of 23 Dec 2026) | 6 | ARCHIVED (snapshot; TRACE.csv and the code say what exists now) | Engineering Lead | 2026-12-23 | Investigating why a V6 screen reuses a module | docs/product/coach-v6/TRACE.csv | — |
| `PRD.md` | Full product requirements (Parent; Coach addendum 3 Dec and 6A; shared platform; business rules; NFRs) | 4 | APPROVED | Product Manager | 2026-12-04 | Product work | founders/product/PARENT_PRD.md, PRD_STATUS_MAP.md | - |
| `founders/product/PARENT_PRD.md` | Parent app requirements | 4 | APPROVED | Product Manager | 2026-11-29 | Parent app work | PRD.md, founders/prototypes/Parent_Plus_Aurora.html | - |
| `founders/01-product.md` | Founder page: what are we building | 5 | APPROVED | Product Manager | 2026-12-05 | Founders | PRODUCT_MASTER.md | - |
| `docs/product/coach-build/00-OPERATING-BRIEF.md` | Coach build direction, order, quality bar, autonomy (4 Dec) | 2/4 | SUPERSEDED (quality bar and autonomy still apply) | Product Manager | 2026-12-05 | Coach work, first | README.md, V4-ROADMAP-WITH-GATES.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-build/README.md` | How to use the Coach build folder, wave list, repo facts | 4 | SUPERSEDED | Engineering Lead | 2026-12-04 | Coach work | FEATURE_MAP.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-build/FEATURE_MAP.md` | One row per Coach and Shared sub-feature: status, code, tests, gap, wave | 4 | SUPERSEDED (still the map of where code and tests live) | Product Manager | 2026-12-04 | Feature work | PRD_STATUS_MAP.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-build/V4-ROADMAP-WITH-GATES.md` | V4 phases V0-V8 and gates G0-G8 (all PASS) | 4 | SUPERSEDED (evidence kept) | Project Manager | 2026-12-16 | Orchestration, release | SESSION_STATE.md section 2b | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-build/V4_DELTA.md` | Difference between the v4 prototype and the build | 4 | SUPERSEDED | UI/UX Specialist | 2026-12-06 | UI work | 11-prototype-v4-guide.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-build/BRANCH_REGISTER.md` | Branch and lane register (union-merged) | 5 | APPROVED (living) | Project Manager | 2026-12-14 | Parallel work (C5) | BRANCH_MANAGEMENT.md | - |
| `docs/product/coach-build/hosted-state.md` | What is applied on the hosted development project | 5 | APPROVED (dated 4 Dec; DATABASE_CHANGES is newer) | Database Expert | 2026-12-04 | Hosted steps | docs/engineering/DATABASE_CHANGES.md | - |
| `docs/product/coach-build/PROMPT-FOR-CLAUDE-CODE.md` | Brief that started the build in December (history; AGENTS.md C11 is current) | 5 | APPROVED | Project Manager | 2026-12-05 | Orchestrator start | session-handover/PROMPTS.md | - |
| `docs/product/coach-v4plus/ (README, 01-PRD, 02-ROADMAP-WITH-GATES, 03-MODULE-SPECS, 04-EXPERTISE-PACKS)` | Coach Plus V4+ PRD, roadmap, 173 requirements, subject packs | 4 | SUPERSEDED (subject packs and safety limits still apply) | Product Manager | 2026-12-16 | V4+ work | REQUIREMENTS-REGISTER.csv, 05-DECISIONS.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-v4plus/REQUIREMENTS-REGISTER.csv` | Status per V4+ requirement (168 Done, 5 Partial on 19 Dec) | 4 | APPROVED (enforced by check:v4plus-register) | Product Manager | 2026-12-16 | V4+ status, traceability | 03-MODULE-SPECS.md | - |
| `docs/product/coach-v4plus/05-DECISIONS.md` | V4+ provisional and founder decisions | 2/4 | SUPERSEDED (privacy, safety and data decisions still apply) | Product Manager | 2026-12-18 | V4+ conflicts | governance/DECISIONS.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-v4plus/ (G1-W2-GATE ... G5-INTEGRATION-PLAN, G4-VERDICT, FOUNDER-ONLY-TESTS)` | V4+ gate evidence packs and founder-only checks | 5 | APPROVED (evidence) | QA Specialist | folder | Release readiness | QA_MASTER.md section 6 | - |
| `docs/product/coach-plus-pm-pack/ (00-11, prototype)` | PM pack: vision, personas, journeys, scenarios, PRD extension, rules, privacy, roadmap, v4 prototype | 4 | SUPERSEDED (08 rules and 09 privacy still apply) | Product Manager | 2026-12-04 | UI and PRD extension | V4_DELTA.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/coach-plus/ (BASELINE.json, PROTOTYPE_TRACE, DECISIONS_LOG, REQUIREMENTS, v3 prototype)` | v3 baseline guards and Coach Plus decisions log (K1-K5 decided) | 4/6 | APPROVED (baseline and decisions); START_HERE and v3 prototype are history | Engineering Lead | 2026-12-04 | Locked-test labels, check:baseline | DECISIONS_LOG.md | Academy-first START_HERE direction |
| `docs/product/home-tutor/FEATURES.md` | 3 Dec home-tutor scope decisions | 2/4 | SUPERSEDED | Product Manager | 2026-12-04 | Coach scope | docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md | Replaced by docs/product/coach-v6/README.md |
| `docs/product/PRD_STATUS_MAP.md` | Per-sub-feature status snapshot (4 Dec; stale, see PRODUCT_MASTER C-06) | 4 | APPROVED (dated snapshot) | Product Manager | 2026-12-05 | Audit only after refresh | FEATURE_MAP.md | - |
| `docs/product/FOUNDER_TEST_SCRIPT.md` | Founder test rows with fictional data and expected results | 5 | APPROVED (living) | Product Manager | 2026-12-18 | Founder testing | FOUNDER-ONLY-TESTS.md | - |
| `docs/product/OPEN_ISSUES.md` | Open product issues (input list) | 5 | APPROVED (living) | Product Manager | 2026-12-05 | Bug fixing, planning | TECH_DEBT.md | - |
| `docs/product/TECH_DEBT.md` | Parked debt and "Founder reminders before launch" | 5 | APPROVED (living) | Engineering Lead | 2026-12-17 | Planning, launch decision | OPEN_ISSUES.md | - |
| `docs/product/BACKLOG.md` | Ticked Coach Plus slice list; feeds check:features; not a queue | 6 | SUPERSEDED | Product Manager | 2026-12-05 | Never to choose work | docs/product/coach-build/FEATURE_MAP.md | Replaced by FEATURE_MAP.md and the wave files |
| `docs/product/BUILD_PLAN.md` | 4 Dec wave plan; order superseded | 5 | SUPERSEDED (task detail only) | Engineering Lead | 2026-12-04 | Task detail | V4-ROADMAP-WITH-GATES.md | Replaced by V4-ROADMAP-WITH-GATES.md |
| `PROGRESS.md and founders/product history files` | Old Coach Plus development log (pinned by BASELINE.json) | 6 | SUPERSEDED (history) | - | 2026-12-05 | Never for requirements | docs/product/SESSION_STATE.md | Replaced by SESSION_STATE.md |

### C. Engineering
| `docs/engineering/REPO_MAP.md` | What each folder is for and what breaks if removed | 5 | APPROVED (reference) | Engineering Lead | 2026-12-19 | Layout questions | testing/INDEX.md | - |
| `docs/engineering/DATABASE_CHANGES.md` | Applied database changes on the dev project, with read-backs | 5 | APPROVED (living) | Database Expert | 2026-12-18 | Any database work (C2) | supabase/migrations, supabase/candidates | - |
| `docs/engineering/AUTH_GOOGLE.md` | Sign up with Google: simulated now, real by one switch, and what the founder sets up for it | 5 | APPROVED (founder, 24 Dec) | Engineering Lead | 2026-12-24 | Google sign-in work | config/public-client.json | - |
| `docs/engineering/architecture/ (ARCHITECTURE, MULTI_WORKSPACE_FOUNDATION, CONSOLIDATED_DATABASE_DESIGN, DATABASE_RELATIONSHIP_REVIEW)` | Architecture and database design (partly Nov-era; code wins on disagreement) | 5 | APPROVED | Engineering Lead | 2026-12-05 | Architecture, database | PRODUCT_MASTER.md | - |
| `docs/engineering/coach-v4plus/ (ARCHITECTURE, MODULE-MAP, MODULE-CONTRACTS, BUILD-PLAN, AI-BUILD-LOOP, PUSH-DEPLOY-PLAN, SEO-HEAD)` | V4+ architecture, 32 modules, contracts, build plan | 5 | APPROVED (architecture and contracts; BUILD-PLAN is replaced by coach-v6) | Engineering Lead | 2026-12-13 | V4+ work | docs/product/coach-v4plus/README.md | - |
| `docs/engineering/features/, design/, development/, specs/, database/` | Per-feature engineering notes, visual tokens, PR workflow, one design spec, auth setup | 5 | APPROVED (reference) | Developer | git | Parent module, UI | - | - |

### D. Quality and testing (master: docs/quality/QA_MASTER.md)
| `docs/quality/QA_MASTER.md` | QA master strategy: document set, statuses, 18 areas, traceability, gates | 3/5 | APPROVED (map) | QA Specialist | 2026-12-19 | Any test work, first | qa/ai-qa/README.md | - |
| `qa/ai-qa/README.md (= QA operating instructions, named QA_INSTRUCTIONS in AGENTS.md)` | The one QA rulebook for every AI tool | 3/5 | APPROVED | QA Specialist | 2026-12-19 | Any test, retest, review or report (A15) | testing/INDEX.md | - |
| `docs/quality/test-plans/README.md` | Scenario ID, category and status vocabulary | 3/5 | APPROVED | QA Specialist | 2026-11-30 | Any testing | QA_MASTER.md | - |
| `testing/INDEX.md` | Where test documents, results and archive live | 5 | APPROVED | QA Specialist | 2026-12-19 | Any QA task | qa/ai-qa/README.md | - |
| `testing/QA_SESSION_STATE.md` | Single QA record, handovers, defect tables | 5 | APPROVED (living) | QA Specialist | 2026-12-19 | QA sessions | QA_MASTER.md section 3 row 16 | - |
| `testing/qa-program/QA_MASTER_PLAN.md` | Whole-product QA program plan by layer (V4 + V4+) | 5 | APPROVED | QA Specialist | 2026-12-16 | Integrated-build QA | qa/ai-qa/README.md | - |
| `docs/quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md and testing/QA-BLOCKER-REGISTER.md` | Permanent QA blockers, guards, exit conditions (second file is read by hosted CI) | 5 | APPROVED | QA Specialist | 2026-12-05 | Blocked tests | testing/QA-BLOCKER-REGISTER.md | - |
| `testing/PROTOTYPE_PARITY.md` | Prototype parity record | 5 | APPROVED | UI/UX Specialist | 2026-12-19 | UI QA | - | - |
| `docs/quality/TRACEABILITY.csv` | Generated requirement-to-status matrix per feature folder (scripts/qa_traceability.py) | 5 | APPROVED (generated) | QA Specialist | 2026-12-19 | Coverage review, release gates | QA_MASTER.md section 4 | - |
| `testing/test-pack/ID_RECONCILIATION.csv` | 2,495 test-ID findings between feature scenario files and the pack (generated by check-scenario-ids.mjs --reconcile) | 5 | APPROVED (generated) | QA Specialist | 2026-12-19 | Next QA pass | QA_MASTER.md section 4 | - |
| `testing/test-pack/ (scenarios.csv 5,350 IDs, FEATURE_PM.csv, test_data.csv)` | Scenario pack with plain-language text | 5 | APPROVED | QA Specialist | 2026-12-19 | Browser and e2e audit | docs/product/<slug>/SCENARIOS.csv | - |
| `testing/v4/ (REGISTER.csv 52 rows, scenarios/S-01..S-46, gates.json)` | V4 test register and scenario contracts | 5 | APPROVED (gates.json lags: PRODUCT_MASTER C-07) | QA Specialist | 2026-12-06 | V4 gate runs | V4-ROADMAP-WITH-GATES.md | - |
| `testing/workbooks/, testing/results/, testing/archive/` | Generated workbooks; run evidence and reports; superseded runs | 5/6 | APPROVED (workbooks generated); archive = ARCHIVED | QA Specialist | folder | Evidence lookup | testing/INDEX.md | - |

### E. Operations and history
| `docs/session-handover/ (RULES-DETAIL, HANDOVER_TEMPLATE, PROMPTS, HANDOVER-2026-12-17-P125, JOB-3-RULES)` | The rules of AGENTS.md in full, handover template, interface prompts, last orchestrator handover, and the founder order of 29 Dec 2026 for Job 3 (rules that enforce themselves) | 3/5 | APPROVED | Project Manager | 2026-12-19 | Session switch | SESSION_STATE.md | - |
| `docs/ai-memory/` | AI Org memory pack: brief, code map, test knowledge, lessons | 5 | APPROVED (reference) | Engineering Lead | folder | Fixtures, orientation | - | - |
| `docs/superpowers/` | 4 Dec voice-feedback plan and home-tutor design spec | 4 | APPROVED | Product Manager | folder | Voice and Coach work | PRODUCT_MASTER.md section 2 row 7 | - |
| `docs/records/` | Move log, change log, consolidation report, scenario-ID baseline, dated QA records | 6 | ARCHIVED (history, except the ID baseline which is checked) | Project Manager | folder | Tracing a change | docs/records/DOCS_CONSOLIDATION_REPORT.md | - |
| `docs/archive/ and testing/archive/` | Superseded documents, pre-5-Dec checkpoints, old lane evidence. Never current requirements | 6 | ARCHIVED | - | folder | Only to recover history | docs/records/docs-rearrangement-moves.csv | - |
| `docs/product/checkpoints/` | Only: 4 Dec handover, v4 V0 audit, QA recovery evidence; future wave reports (max 12 files, enforced) | 5 | APPROVED (evidence) | Project Manager | folder | When SESSION_STATE.md names one | docs/archive/checkpoints/ | Per-session checkpoint files (archived) |
| `docs/quality/MULTI_WORKSPACE_VALIDATION.md`, `LOCAL_SUPABASE_TESTING.md`, `ISSUES.md` | Database gates, local Supabase setup, Nov issue record | 5/6 | APPROVED (ISSUES.md is history) | Database Expert | folder | Database and QA work | docs/engineering/DATABASE_CHANGES.md | - |
| `testing/` (whole folder) | Test pack (5,350 scenario IDs), workbooks, QA blocker register, run evidence, v4 and v4+ suites; navigate with testing/INDEX.md | 5/6 | APPROVED (results = evidence; archive = ARCHIVED) | QA Specialist | folder | Browser, e2e, audit | testing/INDEX.md | - |
| `founders/` | Founder pages 01 and 03, product notes, prototypes (Aurora is the current Parent prototype; Coach/Tutor prototype obsolete) | 4/5 | APPROVED (Aurora); history for COACH_FEEDBACK_RESET, CONSOLIDATED_PRODUCT_ROADMAP, PRODUCT_DECISIONS | Product Manager | folder | Parent app | PRODUCT_MASTER.md | Coach/Tutor prototype (stars, streaks) |
| `ai-workspace/README.md` | Skills install and sync rule; pilot sandbox | 5 | APPROVED (reference) | Engineering Lead | folder | Skill change | docs/README.md "Skills sync rule" | - |
| `.ai-org/` | AI Org adapter manifest (protected path: founder PR only) | 1 | APPROVED (protected) | Founder | folder | Never edit without a founder PR | AGENTS.md A6 | - |

### F. Feature folders under `docs/product/<slug>/` (each is the contract and scenarios for one feature)
Read the folder of the feature you touch; the V4 Coach features are mapped in [product/coach-build/FEATURE_MAP.md](product/coach-build/FEATURE_MAP.md), V4+ in [product/coach-v4plus/REQUIREMENTS-REGISTER.csv](product/coach-v4plus/REQUIREMENTS-REGISTER.csv). Scenario rows are counted from each `SCENARIOS.csv` on 19 Dec 2026. "V3 slice" and "core slice" folders are earlier contracts that locked tests and `check:baseline` still cite: keep them, do not extend them, put new behaviour in a new or current feature folder. "AI-drafted" = contract written by AI and not separately approved by the founder.

| Folder | Family | Files | Status | Note |
|---|---|---|---|---|
| `academy-reports/` | feature | ACCEPTANCE, SCENARIOS (18) | APPROVED | AI-drafted |
| `account-export-closure/` | feature | ACCEPTANCE, SCENARIOS (23) | APPROVED | AI-drafted |
| `attendance-correction/` | feature | ACCEPTANCE, SCENARIOS (42) | APPROVED | AI-drafted |
| `attendance-patterns/` | feature | ACCEPTANCE, SCENARIOS (41) | APPROVED | - |
| `attendance-tile-safety-badges/` | feature | -, SCENARIOS (26) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `cancel-reason/` | feature | ACCEPTANCE, SCENARIOS (40) | APPROVED | AI-drafted |
| `checkins-reports-settings/` | feature | ACCEPTANCE, SCENARIOS (24) | APPROVED | AI-drafted |
| `child-card/` | feature | ACCEPTANCE, SCENARIOS (66) | APPROVED | AI-drafted |
| `child-progress-timeline/` | feature | ACCEPTANCE, SCENARIOS (35) | APPROVED | - |
| `class-announcements/` | feature | ACCEPTANCE, SCENARIOS (50) | APPROVED | - |
| `class-instructor/` | feature | ACCEPTANCE, SCENARIOS (35) | APPROVED | AI-drafted |
| `class-reminders/` | feature | ACCEPTANCE, SCENARIOS (36) | APPROVED | - |
| `coach-needs-you/` | feature | ACCEPTANCE, SCENARIOS (50) | APPROVED | - |
| `coach-plus-class-share/` | feature | ACCEPTANCE, SCENARIOS (113) | APPROVED | AI-drafted |
| `coach-plus-coach-page/` | feature | ACCEPTANCE, SCENARIOS (92) | APPROVED | AI-drafted |
| `coach-plus-p5/` | feature | - | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-plus-restyle/` | feature | ACCEPTANCE, SCENARIOS (17) | APPROVED | AI-drafted |
| `coach-plus-week-fees-unwell/` | feature | ACCEPTANCE, SCENARIOS (112) | APPROVED | AI-drafted |
| `coach-spotlight/` | feature | ACCEPTANCE, SCENARIOS (57) | APPROVED | - |
| `coach-v6/` | V6 product | README, 01 to 10, TRACE | APPROVED | founder directive 23 Dec 2026; the one Coach Plus product reference |
| `coach-v3-menu-toast/` | V3 slice | -, SCENARIOS (26) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-v3-nav-today/` | V3 slice | -, SCENARIOS (26) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-v3-post-contract/` | V3 slice | -, SCENARIOS (21) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-v3-schedule-post/` | V3 slice | -, SCENARIOS (26) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-v3-screens/` | V3 slice | -, SCENARIOS (19) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-v3-students-parity/` | V3 slice | -, SCENARIOS (37) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-v3-topbar-today-tiles/` | V3 slice | -, SCENARIOS (25) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `coach-w1-families/` | feature | ACCEPTANCE, SCENARIOS (34) | APPROVED | AI-drafted |
| `coach-w1-voice-feedback/` | feature | ACCEPTANCE, SCENARIOS (65) | APPROVED | AI-drafted |
| `voice-lab/` | feature | ORDER, CONTRACT, ACCEPTANCE, SCENARIOS (101), PHONE_SCRIPT | APPROVED (ORDER, founder 30 Dec 2026); the rest DRAFT | Admin Voice lab |
| `class-listener/` | feature | ORDER, CONTRACT, ACCEPTANCE, SCENARIOS (116), PHONE_SCRIPT, COST, `facts/` | APPROVED (ORDER, founder 31 Dec 2026); the rest DRAFT | Class listener, test app for a phone |
| `coach-w3-money/` | feature | ACCEPTANCE, SCENARIOS (43) | APPROVED | AI-drafted |
| `coach-w4-business/` | feature | ACCEPTANCE, SCENARIOS (46) | APPROVED | AI-drafted |
| `coach-w5-tutor-extras/` | feature | ACCEPTANCE, SCENARIOS (24) | APPROVED | AI-drafted |
| `onboarding-v2/` | feature | COMMENT_LEDGER, BRANCH_REGISTER (ACCEPTANCE, SCENARIOS to come) | DRAFT | AI-drafted, not separately approved; ledger and branch register only so far |
| `core-academy-onboarding/` | core slice | -, SCENARIOS (33) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `onboarding-v2/` | coach onboarding | -, SCENARIOS (56), TEST_PLAN | DRAFT | independent test author output, not separately approved; implementation pending |
| `core-class-media/` | core slice | -, SCENARIOS (36) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-classes-attendance/` | core slice | -, SCENARIOS (43) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-feedback-observations/` | core slice | -, SCENARIOS (38) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-fees/` | core slice | -, SCENARIOS (46) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-parent-identity/` | core slice | -, SCENARIOS (37) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-parent-workspace/` | core slice | -, SCENARIOS (34) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-profile-photos/` | core slice | -, SCENARIOS (28) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-roster-scan/` | core slice | -, SCENARIOS (41) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-roster/` | core slice | -, SCENARIOS (54) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-shell-diagnostics/` | core slice | -, SCENARIOS (24) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `core-whatsapp-share/` | core slice | -, SCENARIOS (32) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `end-of-day-queue/` | feature | ACCEPTANCE, SCENARIOS (32) | APPROVED | - |
| `excused-attendance/` | feature | ACCEPTANCE, SCENARIOS (36) | APPROVED | AI-drafted |
| `experience/` | exploration | README, prototype v5 HTML (history), gap register | SUPERSEDED | 8 Dec 2026 prototype v5 and gap analysis, integrated from branch docs/prototype-v5-gap-analysis (PR 437); history only, the current UI references are the v4 and V4+ prototypes (AGENTS.md section 4) |
| `fb16-account-setup/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (70) | APPROVED | AI-drafted |
| `fb16-s2-publish-gate/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (9) | APPROVED | AI-drafted |
| `fb16-s3-lean-profile/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (14) | APPROVED | AI-drafted |
| `fb16-s5-deeplink/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (4) | APPROVED | AI-drafted |
| `fb16-s5-google/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (4) | APPROVED | AI-drafted; locked tests |
| `fb16-s5-recovery/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (6) | APPROVED | AI-drafted; locked tests |
| `fb16-s5-session/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (4) | APPROVED | AI-drafted; locked tests |
| `fb18-coach-home-setup/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (48) | APPROVED | AI-drafted |
| `fb19-founder-comments/` | FB19 | UNDERSTANDING (39 founder comments and decisions), LOCKED-PIN-UPDATES-*.md | DRAFT | AI-drafted |
| `onboarding-v2/` | W7 | SPEC (ONB-R01..R26, microcopy, banned lines), DECISIONS (A1..A12, open items), checkpoints/2026-12-21-wave0.md | SUPERSEDED | Replaced by coach-v6 on 23 Dec 2026; invite, search and draft safety rules still apply. AI-drafted (founder chat 21 Dec: Gemini wins on conflicts) |
| `fb18-coach-home-setup/` | FB16/FB18 | ACCEPTANCE, SCENARIOS (56) | APPROVED | AI-drafted |
| `fb19-founder-comments/` | FB19 | UNDERSTANDING, LOCKED-PIN-UPDATES-* | DRAFT | AI-drafted; not separately approved |
| `fb19-profile/` | FB19 | SCENARIOS (12) | APPROVED | AI-drafted |
| `fb19-founder-comments/` | FB19 | UNDERSTANDING, LOCKED-PIN-UPDATES-profile | APPROVED | AI-drafted |
| `fee-receipts/` | feature | ACCEPTANCE, SCENARIOS (42) | APPROVED | - |
| `fee-reminders/` | feature | ACCEPTANCE, SCENARIOS (41) | APPROVED | - |
| `fees-v3-parity/` | V3 slice | -, SCENARIOS (30) | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `followups/` | feature | ACCEPTANCE, SCENARIOS (18) | APPROVED | AI-drafted |
| `holiday-calendar/` | feature | ACCEPTANCE, SCENARIOS (31) | APPROVED | - |
| `kind-checkins/` | feature | ACCEPTANCE, SCENARIOS (27) | APPROVED | AI-drafted |
| `leave-one-batch/` | feature | ACCEPTANCE, SCENARIOS (40) | APPROVED | AI-drafted |
| `login-academy-isolation/` | login | ACCEPTANCE, SCENARIOS (40) | APPROVED | - |
| `login-checkpoint/` | login | - | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `login-recovery/` | login | ACCEPTANCE, SCENARIOS (43) | APPROVED | - |
| `login-session-stability/` | login | ACCEPTANCE, SCENARIOS (37) | APPROVED | - |
| `login-signin-verification/` | login | ACCEPTANCE, SCENARIOS (45) | APPROVED | - |
| `login-signout-change-password/` | login | ACCEPTANCE, SCENARIOS (40) | APPROVED | - |
| `login-signup-password-rules/` | login | ACCEPTANCE, SCENARIOS (46) | APPROVED | - |
| `makeup-classes/` | feature | ACCEPTANCE, SCENARIOS (21) | APPROVED | AI-drafted |
| `monthly-progress-report/` | feature | ACCEPTANCE, SCENARIOS (33) | APPROVED | - |
| `needs-you-fees-overdue/` | feature | ACCEPTANCE, SCENARIOS (72) | APPROVED | locked tests |
| `parent-attendance/` | feature | ACCEPTANCE, SCENARIOS (35) | APPROVED | - |
| `parent-messages/` | feature | ACCEPTANCE, SCENARIOS (31) | APPROVED | AI-drafted |
| `parent-notification-badge/` | feature | ACCEPTANCE, SCENARIOS (32) | APPROVED | - |
| `parent-prd-trace/` | feature | ACCEPTANCE, SCENARIOS (242) | APPROVED | AI-drafted |
| `parent-quick-signals/` | feature | ACCEPTANCE, SCENARIOS (45) | APPROVED | - |
| `parent-reactions/` | feature | ACCEPTANCE, SCENARIOS (41) | APPROVED | - |
| `pause-resume/` | feature | ACCEPTANCE, SCENARIOS (45) | APPROVED | AI-drafted |
| `pilot-polish/` | feature | ACCEPTANCE, SCENARIOS (38) | APPROVED | AI-drafted |
| `provider-checkpoint/` | feature | - | APPROVED | scenarios only (earlier slice, no ACCEPTANCE.md) |
| `provider-listing-publish/` | feature | ACCEPTANCE, SCENARIOS (62) | APPROVED | locked tests |
| `provider-profile-verification/` | feature | ACCEPTANCE, SCENARIOS (55) | APPROVED | - |
| `quick-start-safety-card/` | feature | ACCEPTANCE, SCENARIOS (68) | APPROVED | AI-drafted |
| `repeating-classes/` | feature | ACCEPTANCE, SCENARIOS (22) | APPROVED | AI-drafted; locked tests |
| `restore-archived/` | feature | ACCEPTANCE, SCENARIOS (39) | APPROVED | AI-drafted |
| `safety-indicator/` | feature | ACCEPTANCE, SCENARIOS (38) | APPROVED | AI-drafted |
| `safety-notes/` | feature | ACCEPTANCE, SCENARIOS (43) | APPROVED | - |
| `schedule-changes/` | feature | ACCEPTANCE, SCENARIOS (53) | APPROVED | - |
| `signal-attendance/` | feature | ACCEPTANCE, SCENARIOS (40) | APPROVED | - |
| `smart-attendance-defaults/` | feature | ACCEPTANCE, SCENARIOS (29) | APPROVED | - |
| `staff-roles/` | feature | ACCEPTANCE, SCENARIOS (34) | APPROVED | AI-drafted |
| `support-cases/` | feature | ACCEPTANCE, SCENARIOS (25) | APPROVED | AI-drafted |
| `teaching-path/` | feature | ACCEPTANCE, SCENARIOS (93) | APPROVED | AI-drafted |
| `trial-enrolment/` | feature | ACCEPTANCE, SCENARIOS (31) | APPROVED | AI-drafted |
| `trial-guards/` | feature | ACCEPTANCE, SCENARIOS (34) | APPROVED | AI-drafted |
| `trial-requests/` | feature | ACCEPTANCE, SCENARIOS (101) | APPROVED | AI-drafted |
| `venue-reschedule-history/` | feature | ACCEPTANCE, SCENARIOS (18) | APPROVED | AI-drafted |
| `web-push/` | feature | ACCEPTANCE, SCENARIOS (39) | APPROVED | locked tests |


## Superseded documents and their replacements
| Superseded | Replaced by | Why kept |
| [product/BACKLOG.md](product/BACKLOG.md) | [product/coach-build/FEATURE_MAP.md](product/coach-build/FEATURE_MAP.md) + wave files | Feeds `check:features` |
| [product/BUILD_PLAN.md](product/BUILD_PLAN.md) | [product/coach-build/V4-ROADMAP-WITH-GATES.md](product/coach-build/V4-ROADMAP-WITH-GATES.md) | Task detail |
| [../PROGRESS.md](../PROGRESS.md), `founders/product/` history files | [product/SESSION_STATE.md](product/SESSION_STATE.md) | `BASELINE.json` pins them |
| v3 prototype and `product/coach-plus/START_HERE.md` | v4 prototype ([product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html](product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html)), then V4+ prototype | Locked acceptance tests are tied to v3 |
| Old Coach/Tutor prototype (stars, streaks) | none (not a requirement) | `e2e/prototype-visuals.spec.ts` still compares to it |
| `testing/qa-scenarios.*`, `testing/test-matrix.*` | `docs/product/<slug>/SCENARIOS.csv` + `testing/test-pack/` | Scripts still read them |
| Everything under `docs/archive/` and `testing/archive/` | The row above that covers its subject | History and evidence; see [archive/README.md](archive/README.md) |

## Duplicates found and how they are handled
Byte-identical files on 19 Dec 2026 (documents, CSV, HTML, text; skills mirror excluded): 5 groups, 13 redundant copies. Four groups (12 copies) are run-scoped evidence stubs under `testing/archive/`, `testing/qa-runs/` and `testing/support/` (`README_ARCHIVE.md` boilerplate and three `FIXTURE-PLAN.csv`): kept, not merged, because each sits beside the evidence it describes. The fifth is the font licence, which must exist in `assets/fonts/` (source) and `public/licenses/` (served): kept. No active duplicate document exists. `.claude/skills/` is a required byte-for-byte copy of `.agents/skills/` (check SP-01), not a duplicate to remove.
