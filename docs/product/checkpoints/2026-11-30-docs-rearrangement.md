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
