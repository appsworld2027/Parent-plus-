# Handover — 1 Dec 2026 evening (Maya, AI PM)
Status: Saved locally, Synced to GitHub when the PR below is pushed; not yet Verified by a fresh session.
Repo appsworld2027/Parent-plus-; parent MM/development at 570270d (includes PR #93, 570270d).

## Objective
Make the Coach Plus app match approved prototype V3 and prove it screen by screen. Founder saw the app is far from V3 (screenshot 1 Dec) and asked for UI parity plus the parent-message fixes.

## Decisions (founder, explicit, 1 Dec; recorded in DECISIONS_LOG.md, PR #93)
K1 prototype V3 wins ("Sport" locked test superseded; it sits in e2e/acceptance, so changing it needs a human-requested PR). K2 and K3 prototype V3 wins. K4 coach or a teaching Owner may correct attendance. K5 drop the parent-agreement tick for now.
Still open: families told automatically vs coach taps send; make-up eligibility (D-11).

## Done, with evidence
- Baseline v2 and authority order: PRs #71, #73 merged. Other session merged #72, #74-#79; DEF-B1 attendance fix is PR #75 (its contract-lock failed on deliberately changed assertions; not retested by me). main = MM/development at 1b7df92 before #93.
- PR #93: all 7 checks passed on a1b448f, merged 570270d. The Vercel preview failed only because of the free-plan limit (100 deployments/day, retry after 24 hours).

## Not done
- No screen-by-screen comparison of the running app against V3 has ever been made. Never claim visual parity without screenshots.
- Track A (UI parity: V3 navigation Today, Schedule, Post, Students, Fees; Today screen; the + button covers the Feedback label; replace old-mock visual checks for Coach screens) not started.
- Track B (parent messages DEF-B2, B3, B4, also check DEF-B12) not started.
- Stale: the 2026-12-01 baseline-v2 checkpoint and Project doc claude/CHECKPOINT-coach-baseline-audit-2026-11-30.md still say #74 blocked, #72 open, DEF-B1 next.

## Traps
- Fetch with: git fetch origin '+refs/heads/*:refs/remotes/origin/*' (default refspec is main only).
- Vercel preview may not deploy until the limit resets; capture both sides in a local browser (chrome and python playwright exist; package installs were blocked in the previous environment).
- Protected paths (.github/workflows, .ai-org, CODEOWNERS, e2e/acceptance) change only through a human-requested PR. Release to main needs founder /approve. No new paid service (a Vercel Pro upgrade is the founder's call).
- Database changes: additive only, parentplus-dev, controller applies after review with a checkpoint first.

## Exact next step
1. Read SESSION_STATE.md and this file; check open PRs.
2. Track A first: capture V3 prototype and the current app at the same phone size, list every gap, send it to the founder, then build.
3. Track B: failing tests first for DEF-B2/B3/B4, check DEF-B12.
Done when each screen is marked matched, partial or missing with look, flow and behaviour each verified by screenshots, and the founder test script rows are run on the preview.
