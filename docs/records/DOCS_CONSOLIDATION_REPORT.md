# Documentation consolidation, change log and validation report (19 Dec 2026)

Status: ARCHIVED record (history; the live rules are AGENTS.md A16 and [../MASTER_INDEX.md](../MASTER_INDEX.md)). Assignment: founder master assignment "Documentation consolidation, version governance and directory architecture", 19 Dec 2026. Branch `docs/consolidation-p-doc`, parent `MM/development` @ c4d3a95f. Role: Principal Documentation Architect / Product Operations.

## 1. Finding that shaped the work
The repository was already consolidated by the 5 Dec 2026 documentation pass: one rulebook (AGENTS.md), one index (docs/README.md), one live record (SESSION_STATE.md), one QA rulebook (qa/ai-qa/README.md), one archive (`docs/archive/`, `testing/archive/`) and a checker (`npm run check:docs`). A second restructure into the template tree of the assignment (`docs/qa/`, `docs/engineering/`, `testing/workbooks/`, ...) would have broken 7 to 65 files per folder that pin current names (scripts, locked tests, `BASELINE.json`, CI workflows that only the founder may edit). So the work **extended the existing system** instead of creating a competing one, and filled the gaps the audit found:

| Gap found | Fix |
|---|---|
| No register with authority, status, owner, replacement per document | `docs/MASTER_INDEX.md` (lifecycle DRAFT / IN REVIEW / APPROVED / SUPERSEDED / ARCHIVED; 56 governed rows plus 97 feature folders; status vocabulary enforced by `check:docs`) |
| No single product document; subjects scattered over PRD, PM pack, V4, V4+ | `docs/product/PRODUCT_MASTER.md` (13-subject map to the owning document, traceability, conflict register C-01 to C-08, founder decisions) |
| No single QA strategy; QA rules spread over 6 documents | `docs/quality/QA_MASTER.md` (18-area map, statuses, traceability chain, gates). QA operating instructions stay `qa/ai-qa/README.md` (named in AGENTS.md); a second file would compete |
| Test IDs could be lost silently | `scripts/check-scenario-ids.mjs`, `npm run check:scenarios` (in `npm run check`): 10,453 IDs baselined in `docs/records/scenario-ids-baseline.txt`; retire only through `docs/records/scenario-ids-retired.txt`; control pair tested (DG-08) |
| Entry documents pointed to superseded or archived files | README "Start here" rewritten (it linked PROGRESS.md, Coach START_HERE and the archived developer guide as current); BUILD_PLAN and PRD_STATUS_MAP got supersession / snapshot banners |
| No rule against Final/New/Copy file names | `check:docs` rule "AMBIGUOUS NAME" (product names v3, v4, V4+ are allowed); test DG-06 |
| AI agents had no standing documentation rule | AGENTS.md A16 (tool-independent), CLAUDE.md bullet, A3 reads the masters, START-HERE.md pointer, `docs/README.md` points to the register |

## 2. Authoritative documents (exact paths)
| Subject | Path |
|---|---|
| Rulebook (all AI tools) / Claude entry | `AGENTS.md` / `CLAUDE.md` |
| Document register | `docs/MASTER_INDEX.md` |
| Reading sequences | `docs/README.md` |
| Product master | `docs/product/PRODUCT_MASTER.md` |
| Product requirements | `PRD.md`, `founders/product/PARENT_PRD.md`, `docs/product/coach-build/00-OPERATING-BRIEF.md`, `docs/product/coach-v4plus/01-PRD.md` |
| Feature specs | `docs/product/<slug>/ACCEPTANCE.md`; V4 map `docs/product/coach-build/FEATURE_MAP.md`; V4+ `docs/product/coach-v4plus/REQUIREMENTS-REGISTER.csv` |
| Live state | `docs/product/SESSION_STATE.md` |
| QA master / QA instructions | `docs/quality/QA_MASTER.md` / `qa/ai-qa/README.md` |
| Test IDs | `docs/product/<slug>/SCENARIOS.csv`, `testing/test-pack/scenarios.csv`, baseline `docs/records/scenario-ids-baseline.txt` |
| Evidence and reports | `testing/results/` (index `testing/INDEX.md`) |
| Archive (never current) | `docs/archive/`, `testing/archive/` |

## 3. Documentation change log
| # | Change | Files |
|---|---|---|
| 1 | Added document register | `docs/MASTER_INDEX.md` (new); the "Active documents" table of `docs/README.md` moved into it with added columns and rows (no row dropped; rows for checkpoints, quality extras, founders, ai-workspace, `.ai-org`, testing added) |
| 2 | Added product and QA masters | `docs/product/PRODUCT_MASTER.md`, `docs/quality/QA_MASTER.md` (new) |
| 3 | Added test-ID governance | `scripts/check-scenario-ids.mjs`, `docs/records/scenario-ids-baseline.txt`, `docs/records/scenario-ids-retired.txt`, `package.json` (`check:scenarios`, added to `check`) |
| 4 | Extended the docs checker | `scripts/check-docs.mjs`: mandatory masters, index = README + MASTER_INDEX, allowed statuses, row paths exist, every `docs/product` folder registered, ambiguous-name rule, AGENTS must name the register |
| 5 | Added governance rule A16 | `AGENTS.md` (header, A3, A16, section 4 first row), `CLAUDE.md` (one bullet; 13 lines, cap 30) |
| 6 | Repaired entry points | `README.md` "Start here", `START-HERE.md`, `docs/README.md` |
| 7 | Supersession banners | `docs/product/BUILD_PLAN.md`, `docs/product/PRD_STATUS_MAP.md` |
| 8 | Tests | `tests/docs-governance.test.ts` DG-06 to DG-09 |
| 9 | This report | `docs/records/DOCS_CONSOLIDATION_REPORT.md` |

## 4. Metrics
Counting rule: documents = tracked `.md`, `.xlsx`, `.docx`, `.pdf` outside the byte-identical skills mirror (`.claude/skills`, `.agents/skills`); CSV data, HTML prototypes and JSON are counted separately. Before = `MM/development` @ c4d3a95f; After = this branch.

| Metric | Before | After |
|---|---:|---:|
| Total documents | 780 | 784 (+4: MASTER_INDEX, PRODUCT_MASTER, QA_MASTER, this report; the two ID lists are data files, not counted) |
| Product, engineering and other active documents (excl. archive, testing, checkpoints, records) | 234 | 237 (+PRODUCT_MASTER, MASTER_INDEX, QA_MASTER) |
| Testing documents (testing/ and qa/, excl. archive) | 244 | 244 (unchanged; QA_MASTER sits in docs/quality) |
| Archive documents | 287 | 287 (nothing moved) |
| Records documents | 8 | 9 |
| Duplicate documents (byte-identical, active) | 0 (13 redundant copies, all archive stubs or a font licence, kept) | 0 (same 13, now documented) |
| Superseded documents carrying a replacement banner | 3 of 5 | 5 of 5 |
| Ambiguous folders | 4 groups, undocumented | 4 groups, documented (see section 5) |
| Authoritative documents with a register row (authority, status, owner, replacement) | 0 columns for status/owner; 41 rows | 56 governed rows + 97 feature folders, status vocabulary enforced |
| Master documents for product / QA / index | 0 / 0 / 1 (index without status) | 1 / 1 / 1 |

Measured with `/tmp/metrics.py` (git ls-files); After adds the four new Markdown files by count because they are not yet committed at measurement time.

## 5. Directory decisions
Nothing was moved or deleted: no source, config, migration, workflow, workbook or evidence file was touched. Findings kept as they are, each with the reason:
- `docs/product/coach-plus*` (7 folders) and `coach-v3-*`, `core-*`, `fees-v3-parity`: earlier slice contracts. Names are cited by 7 to 65 files outside docs (scripts, locked acceptance tests, `BASELINE.json`). Marked as slices in MASTER_INDEX section F; new behaviour goes to current feature folders.
- `docs/records/` (change history) vs `docs/archive/` (superseded documents): different purposes, both ARCHIVED class, listed in the index.
- `testing/results/` (current evidence) vs `testing/qa-runs/` (run requests) vs `testing/archive/`: explained in `testing/INDEX.md`.
- `testing/v4/` vs `testing/v4plus/`: product versions, not file versions.
- Empty folders: none (Git tracks none). Duplicate folders: none.

## 6. Conflicts, decisions for the founder, test reconciliation
Conflicts identified (preserved, not resolved by me): C-01 to C-08 in [../product/PRODUCT_MASTER.md](../product/PRODUCT_MASTER.md) section 4. New ones found by this audit: C-06 (PRD_STATUS_MAP is a 4 Dec snapshot), C-07 (`testing/v4/gates.json` shows V2 to V8 `open` while SESSION_STATE records G1 to G8 PASS). Also found: `SESSION_STATE.md` is at 259 of its 260-line cap and its first line still says "rest 7 Dec"; the next editor must fold older blocks first.

Decisions needing the founder: FR-01 to FR-07, DEBT-17 to DEBT-19, C-01 to C-04 (list in PRODUCT_MASTER section 5). Nothing in this change needs a founder decision to merge into `MM/development`; release to `main` still needs `/approve`.

Test reconciliation (nothing removed): 4,527 distinct feature scenario IDs, 5,350 pack IDs, 8 repeated inside a single feature file, 832 feature IDs absent from the pack, 1,655 pack-only IDs, no ID shared by two feature folders. Execution results were not modified.

## 7. Validation
Executed on branch `docs/consolidation-p-doc` (QUALITY_GATE=off, full `npm run check`, exit 0):
| Step | Result |
|---|---|
| typecheck | PASS |
| unit tests | PASS: 551 files, 6051 tests, 2 expected fail |
| component tests | PASS: 285 files, 2034 tests |
| `check:docs` | PASS: 0 problems |
| `check:scenarios` | PASS: 10,453 baseline IDs, 10,453 current, 0 retired, 0 problems |
| `check:qa` | PASS: 34 lane result files, one report format |
| V4 and V4+ register checks | PASS: every Done row has real code and tests |
| Baseline run before the fix | one failure, DG-02, caused by an unguarded `readdirSync('docs/product')` in the new checker in an empty repo; fixed and covered by DG-06 to DG-09 |
| Playwright e2e, export builds, Vercel preview of this branch | NOT RUN: documentation and checker change only, no app code touched |
Negative controls proven: a fake test ID makes `check:scenarios` exit 1; `Product_Final.md` is reported as AMBIGUOUS NAME; a lost ID passes only when retired (DG-06, DG-08).

## 8. Second pass (19 Dec 2026, evening): audit against the assignment text and gap closure
Scorecard against the ten sections of the assignment, after the first pass was merged (PR #701) and re-read line by line:
| Assignment item | State | Evidence |
|---|---|---|
| A. Full audit | Done structurally (every tracked document classified in MASTER_INDEX; 97 feature folders); contents were compared by an automated overlap scan, not read line by line by a human | Overlap scan below |
| B. Authority and conflicts | Done for subjects; 8 conflicts preserved, none resolved silently | PRODUCT_MASTER section 4 |
| C. Product master | Done as a subject map to the one owning document per subject. Requirement text was NOT merged into one file: the owning documents are already single per subject and the scan found no duplicated text to merge | PRODUCT_MASTER, overlap scan |
| D. QA master, traceability | Master done; traceability matrix and ID reconciliation register now generated (this pass) | TRACEABILITY.csv, ID_RECONCILIATION.csv |
| E. Directory rationalisation | Not restructured by design (names are pinned by locked tests and scripts); archive moves were done separately by PR #702 | section 5 |
| 3. Master instructions | CLAUDE.md, AGENTS.md A16, README, START-HERE done. The QA instructions file is `qa/ai-qa/README.md`, not a new `QA_INSTRUCTIONS.md`, to avoid two competing instruction systems | AGENTS.md A3, A15, A16 |
| 4. Version governance | Statuses enforced by `check:docs`; ambiguous names rejected; every banner that claims SUPERSEDED or history names its replacement (13 with pointers, 6 matches were false positives in prose) | check:docs |
| 7. Validation | Executed; see below | |
Overlap scan: 334 active Markdown documents (309 long enough to compare), six-word shingle similarity, pairs at 20 percent shared text or more: 0. No active document duplicates another, so there was nothing to merge or remove.
Added in this pass: `scripts/qa_traceability.py` and `docs/quality/TRACEABILITY.csv` (104 feature folders, 38 TRACED, 66 GAP, mostly "no literal test reference"; a review list, not a verdict); `check-scenario-ids.mjs --reconcile` and `testing/test-pack/ID_RECONCILIATION.csv` (832 feature IDs not in the pack, 1,655 pack-only IDs, 8 repeated IDs); test DG-10.
Honest remaining work, not claimable as done: (1) adding the 832 missing feature IDs to the pack with status NOT RUN and linking the 1,655 pack-only IDs to acceptance criteria is a QA data task; (2) reading all 334 documents for conflicting requirements needs a human or a dedicated review session, the scan only proves they are not copies; (3) an independent reviewer (AGENTS.md C6) has not yet checked this work, self-review is not independent.
