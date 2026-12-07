# Checkpoint: Coach Plus baseline v2 realignment (1 Dec 2026)

**Role:** Maya (AI PM), Claude Code. **Skills invoked:** anuman-operating-system, session-handover, writing-plans (no separate plan file was written), dispatching-parallel-agents, systematic-debugging, test-driven-development and verification-before-completion (invoked earlier in this session). Cezar not run.

## Objective (founder, 30 Nov)
Look inside test scenarios and the database; set the proper order of authority; realign product documents, test cases and Git workflows to the new prototype.

## Decisions
- Order of authority: (1) approved prototype and explicit founder decisions; (2) reconciled requirements; (3) compatible rules and architecture; (4) existing code, tests, workflows. Source: BASELINE.json v2.
- No original scenario expectation changed; prototype targets are separate NOT RUN rows.
- Protected files go in their own PR; the guard is not bypassed (no branch renaming or override).

## Done, with evidence
- PR #73 merged as 44e9801 from a5fd940; merged tree identical to the tested head.
- GitHub on a5fd940: all checks success; browserless 1689/1689; Playwright 408 passed, 1 skipped.
- On the merged tree: baseline 0 problems; strict trace 54/54, 0 problems. Step map 7 built, 43 partly, 4 missing.
- Review evidence and what was applied or rejected: ../coach-plus/reconciliation/v2/README.md.
- Independent agent review: first version BLOCKED (valid checks overwritten, guard failure, two wrong statuses); re-review approve with fixes; fixes applied. The last small fixes and the e2e date fix were not re-reviewed.
- e2e/monthly-report.spec.ts: failed on CI at 00:01 IST on 1 Dec (fixture class fell in the previous month). Fixed with assertions unchanged; passed in the same window.

## Branch register
| Branch | Parent | Start | Purpose / destination | PR | Reviewed | Tests | Status |
|---|---|---|---|---|---|---|---|
| ai/coach-plus-prototype-realignment | MM/development | da993a6 | Baseline v2 realignment, into parent | #73 | agent review, see above | before 1685/1685; after 1689/1689, e2e 408+1 skipped | MERGED (44e9801) |
| ai/coach-plus-ci-workflows | MM/development | da993a6, synced with 44e9801 | CI and agent manifest, into parent | #74 (draft) | covered by the docs/workflow review; no separate review | all success except guard (expected failure) on debe5c0 | BLOCKED: protected paths need the founder's route |
| ai/g7-staff-roles-b2 | MM/development | f09a898 | Staff invites. Owned by another session | #72 | not reviewed here | not checked here | IN PROGRESS, not mine; conflicts with 44e9801 in PROTOTYPE_TRACE.md |
| maintenance/* (2 branches) | see earlier checkpoint | - | content already integrated | - | earlier audit | - | ALREADY INTEGRATED (by content, 30 Nov audit) |
| p0/private-ai-org-connectivity | unknown | - | preserved | - | diff not reviewed | - | BLOCKED |

Overall: **IN PROGRESS** (branches above are not all integrated). `main` unchanged at e239276.

## For the owner of PR #72
Resolve PROTOTYPE_TRACE.md by keeping the v2 statuses and totals, then applying only your staff row. Staff scenarios and tests were left untouched. Hosted objects from your branch are already on parentplus-dev.

## NOT RUN / not checked
Local vitest and Playwright (no packages installed); checks on the merge commit (a push to MM/development runs only the mirror until #74 lands); Vercel preview; devices; behaviour of the database defects (read from definitions only).

## Open
- Founder: conflicts K1-K5 (DECISIONS_LOG.md); the route for protected files (#74).
- Existing automated tests that must change with each rebuild: v2/README.md. The prototype-visuals test still uses the old mock.
- Database: DEF-B1 to B4, B12; hosted objects without source (DATABASE_CHANGES.md). No database change made.

## Next step
DEF-B1: the attendance assistant may save only first marks. Failing test first; additive change; apply to parentplus-dev and record. Coordinate with PR #72 first (same staff area). Done when a test shows the assistant cannot change a saved mark.
