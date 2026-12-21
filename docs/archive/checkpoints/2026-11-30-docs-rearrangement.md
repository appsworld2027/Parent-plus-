# Checkpoint: docs rearrangement (30 Nov 2026)
Product: Parent Plus. Feature: docs-rearrangement. Branch: MM/development. Status: Saved locally, then pushed (see git log). Not yet Verified by a fresh session.

## 1. Objective
Founder instruction (AGENTS.md Part 1 and "Part 2" of the 30 Nov request): Task 1 add the master instruction; Task 2 carry out the approved review plan in order (facts, master pages, move and relink on a task branch, archive, rebuild workbooks).

## 2. Decisions (founder, 30 Nov, in chat)
- Report's folder structure and order approved. Part 1 applies (privacy no issue before launch; build fast; act on founder's behalf).
- Prototype comment about a "real schedule" is unverified: do not block, do not call it fictional.
- Main release stays through a pull request (branch protection); not touched this session.

## 3. Done with evidence
- Fetched MM/development: only difference from 11f2e73 is my own commit (below).
- cacd7f8 (pushed directly to MM/development): tests/security-hardening-candidate.test.ts failed at 00:50 IST because the ended-class fixture was `now()-3h`, which fell on the previous IST day, so get_parent_today_signals returned 1 row instead of 2. Fix kept the same assertions. Follow-up commit made the ended class start at IST midnight and end halfway to now, so it is always today and strictly ended. Verified by running the file with a faked clock at 00:00:00.5, 23:59:59.9, 12:00 and 00:01 IST: 16/16 pass each. Assertions unchanged (including "signal on an ended class is refused").
- Baseline before any move (after those two commits): `npm run check` green: 96 unit files / 1128 pass (2 expected fail), 12 component files / 73 pass. `npm run check:features`: 23 ticked, 6 gaps (advisory). `node scripts/check-doc-links.mjs` (new advisory script): 395 markdown files, 511 relative links, 2 broken (ai-workspace/operations/AGENT-DASHBOARD.md -> .github/workflows/ai-org-dashboard.yml; docs/README.md -> ../founders/README.md).
- Task 1: Part 1 added word for word near the top of AGENTS.md; conflicting lines in AGENTS.md, README.md (pause line), CLAUDE.md and ai-workspace/instructions/superpowers.md updated. Skill copies under .agents/.claude had no conflicting rule and were not changed (copies still identical).

## 4. Still conflicting (protected, not edited)
.ai-org/manifest.json (founder governance and approval settings), .github/workflows/** (approval and contract-lock checks), CODEOWNERS, e2e/acceptance/**. Changing them needs a human-requested PR.

## 5. NOT RUN
npm run test:e2e, export:web, export:android, hosted database checks, CI.

## 6. Next
Task 2 step 1 (correct facts) using ParentPlus_File_Verdicts.xlsx and the report https://claude.ai/artifact/XkJHz6HazisFS4bAsgtoxB; then master pages; then moves on branch docs/rearrange.

## Update: Task 2 steps 1-5 done (30 Nov 2026)
- Step 1 facts corrected: BACKLOG (6 Coach Plus lines ticked with evidence; slugs unified with feature folders), SESSION_STATE reduced to one pointer (old log moved to checkpoints/2026-11-27-to-29-session-state-log.md), README pause line, database statement (AGENTS.md, README), class-share SC-047 (false pass: code blocks 2-letter parts, test RV-2), parent-quick-signals contract (was "draft, no code"), founder test script (duplicate row numbers fixed; stale row dropped; rows 82-85), START_HERE gates line.
- Step 2 master pages: founders/01-product.md, 02-status.md, 03-decisions.md; docs/engineering/DATABASE_CHANGES.md (29 hosted changes, read from Supabase 30 Nov); docs/product/OPEN_ISSUES.md.
- Step 3 moves (branch docs/rearrange, merged 06bb98c): 142 files moved to docs/engineering, quality, records, archive; map in docs/archive/records/docs-rearrangement-moves.csv. Before: check green, 2 broken links, 6 feature gaps. After: check green (1128+73), 1 broken link (pre-existing, missing workflow file, now in archive), 3 feature gaps.
- Step 4: 23 pointer files removed after every link was repointed; rule in docs/DOCUMENTATION_OPERATING_SYSTEM.md updated.
- Step 5: all 54 workbooks regenerated and match their CSVs (19 had missed 48 rows); child-card/trial-requests absorbed the coach-plus-child-card/coach-plus-trial-waitlist rows (scripts updated); every PASS row names an existing test file except 6 citing a checkpoint, CI or hosted check; 2 PASS rows with session-only evidence set to NOT RUN. 454 PASS / 1,920 NOT RUN / 0 FAIL of 2,374.
- Not moved on purpose (kept per instruction or referenced by protected files): feature folders, checkpoints, founders/prototypes, docs/archive/ai-workspace/validation/evidence images, ai-workspace/pilots (a workflow references it), docs/consolidation snapshots, ai-workspace/organization, protected paths.
- Not done: the 14 verdict MERGE-INTO text merges other than the two folder pairs (originals kept in place); the prototype name anonymisation (founder said not to block; comment unverified); history rewrite; app e2e, export:web, export:android and hosted checks NOT RUN.
- Skills used: using-superpowers, session-handover, verification-before-completion (checks run and read). Not used: writing-plans/TDD (documentation task, one test-fixture fix verified at four clock times). Cezar not run. Independent review: pending.

## Update: prototype authority audit (30 Nov 2026)
- Audit result: prototype HTML equals a fresh build of its sources (checked). 14 phases, 54 steps; app status Built 28, Partly 17, Not built 9. Before this pass: zero scenario rows, zero tests and no requirement or PRD file referenced the Coach Plus prototype; PRD, prototype README, PRODUCT_BRIEF (AI memory), ARCHITECTURE/PROGRESS titles, GAP_TABLE ("Missing" for built slices) and the VIS visual tests all pointed at the 19 Nov Coach/Tutor idea.
- Added: docs/product/coach-plus/PROTOTYPE_TRACE.md (step map, PP-F crosswalk, design differences); `npm run check:prototype` (advisory; shown to fail when a row is removed and when the prototype source changes without a rebuild); `npm run check:links`; banners and links in AGENTS.md, CLAUDE.md, PRD.md, START_HERE, REQUIREMENTS, PRODUCT_BRIEF, founders pages, test-plan rules and engineering notes; GAP_TABLE refreshed.
- Decision (reversible): keep current Coach visuals until missing journeys are built, then restyle to the Coach Plus pastel palette and replace VIS-01..04 coach checks. Not done now.
- Not changed on purpose: testing/test-pack (generated 29 Nov) still lists coach-plus-child-card and coach-plus-trial-waitlist; running scripts/build-test-pack.py re-quotes every SCENARIOS.csv and drops 50 merged TEST_DATA rows, so it must be fixed before regenerating. The 9 not-built and 17 partly-built steps have no build plan yet.
- Checks after: npm run check green (1128 + 73), check:features 3 gaps, check:links 1 broken (pre-existing), check:prototype 0 problems. e2e, exports, hosted: NOT RUN.
