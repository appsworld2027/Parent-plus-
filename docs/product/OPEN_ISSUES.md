# Open issues and open decisions (master list)

Created 30 Nov 2026 from the [review report](https://claude.ai/artifact/XkJHz6HazisFS4bAsgtoxB), [session 7 handover](../archive/checkpoints/2026-11-29-session7-handover.md) and [launch plan](../archive/product/coach-plus/LAUNCH_PLAN.md). Each line says where it came from. "Reported" means a reviewer or AI helper found it and nobody re-checked it. Under AGENTS.md Part 1 the founder only has to act where a line says "Founder".

## Decisions already taken (30 Nov 2026, founder, in chat)
- Privacy: no real child data before launch, so privacy is not a gate for product data (AGENTS.md Part 1 A).
- `parentplus-dev` is a development database, no real data ([DATABASE_CHANGES.md](../engineering/DATABASE_CHANGES.md)).
- Review report's folder structure and order of work approved.
- The prototype comment about a "real schedule" is unverified: do not block work for it and do not call it fictional ([founders/prototypes/Parent_Plus_Aurora.html](../../founders/prototypes/Parent_Plus_Aurora.html), line 292).

## Open issues
Founder instruction 30 Nov 2026 (chat): I-1 (retire hosted test accounts) and I-4 (leaked-password protection) are skipped; do not do them or remind the founder until the founder says the product is ready for launch. I-11 is launch-time only and needs nothing now.
| # | Issue | Source | Owner / next step |
|---|---|---|---|
| I-1 | Hosted fictional test accounts and one verified provider row still exist; their passwords appeared in logged SQL calls and count as burned | [session 7 handover](../archive/checkpoints/2026-11-29-session7-handover.md) step 1 | AI: retire (founder said "do all next steps"), after the manual gaps below close |
| I-2 | Second independent review of migrations 062 and 063 not done (self-tested only) | session 7 handover | AI: fresh reviewer agent |
| I-3 | Manual checks not run: founder rows 35 (batch archive and restore), 36 (leave before marked class), 32 blank-stage message in a browser, parent-side screens, real WhatsApp share, real phone push | session 7 handover | AI where cloud-reachable; real phone: Founder |
| I-4 | Leaked-password protection on `parentplus-dev` is a dashboard setting | session 7 handover step 6 | Founder (only the dashboard owner can) |
| I-5 | (Updated 30 Nov) PRs 64 and 69 are merged. `main` is again behind `MM/development` (G7 step 1) | audit of 30 Nov | Release goes through a pull request; see [AGENTS.md](../../AGENTS.md) |
| I-6 | Safety card: needs analysis says emergency contact and authorised pick-up are needed before real children join; none found in app or database code | review report section 2 "Safety card"; [needs analysis](../archive/product/coach-plus/COACH_NEEDS_ANALYSIS.md) | Product decision; AI can build once decided |
| I-7 | Trial "accept" does not hold a seat although a requirement says it should | review report; [trial-requests contract](trial-requests/ACCEPTANCE.md) | Product decision |
| I-8 | Scenario sheets: after the 30 Nov rebuild all 54 workbooks match their CSVs (the 19 that missed 48 rows are fixed); 454 of 2,374 scenarios are PASS, 1,920 NOT RUN, 0 FAIL. Two PASS rows with no durable evidence were set to NOT RUN. Core, login and provider sets still show few passes although their tests pass: rows need mapping to tests one by one | review report; [move/rebuild record](../archive/records/docs-rearrangement-moves.csv) | AI: map rows to tests as features are next touched |
| I-9 | Reported only: two evidence images labelled "hosted" are identical to local ones; another shows a fees loading error its report does not mention | review report "Evidence images" | AI: re-check, then relabel in `docs/archive/ai-workspace/validation/evidence/` |
| I-10 | Product-direction conflicts in founder pages: sign-in method (phone code or email), pricing (free for coaches vs paid in prototype), stars and streaks vs the no-scores rule | review report "Product direction" | Product decisions; see [founders/03-decisions.md](../../founders/03-decisions.md) |
| I-11 | Paid-service and credential items: Firebase key for native push, AI provider key, trademark check for "Coach Plus" | [launch plan](../archive/product/coach-plus/LAUNCH_PLAN.md) gate 4 | Founder |
| I-12 | (Updated 30 Nov) No PR is open. Two maintenance branches have commits not in `MM/development`, but their changes are already there: do not merge. `p0/private-ai-org-connectivity` stays preserved; its diff was not reviewed | [audit](coach-plus/reconciliation/CI_AND_CONTEXT.md) | Founder, before any deletion |
| I-13 | Not independently reviewed: all self-built features before 29 Nov; Cezar not installed | [SESSION_STATE log](../archive/checkpoints/2026-11-27-to-29-session-state-log.md) | AI: fresh reviewer where useful |

## Public repository
The repository is public. The review reported security notes, test-account addresses and a GitHub no-reply email in docs ([DEVELOPER_GUIDE.md line 171](../archive/engineering/DEVELOPER_GUIDE.md)). Per AGENTS.md Part 1 this is not a gate. Tidy-ups are in plan step 4; making the repository private or rewriting history is a separate founder choice, not started.
