# Parent Plus whole-product QA program (V4 + V4+)

Owner: Q18 (QA Lead, session `Claude QA | Q18`). Started 16 Dec 2026 at the founder's request ("rigorous QA of the entire V4 and V4+, the way the best QA and product teams test end to end"). Not product code. Rulebook: `qa/ai-qa/README.md`. Statuses: PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN, each non-PASS with a reason. Fictional data on `parentplus-dev` only; never production; no paid service.

## 1. What this program is (and is not)
- **Is:** an independent, end-to-end release-quality assessment of the integrated product (`MM/development`, which holds V4 with the V4+ space behind the `personalisedSpace` flag), run as a loop: Plan -> Execute -> Verify -> Critique -> Report, by specialist AI roles that hand work to each other through typed files.
- **Is not:** the per-PR review the build team already runs (P126/QA-n twins review each lane PR before merge). We do not duplicate that; we test what only the integrated whole shows: journeys across modules, phases of use, failure and recovery, accessibility, privacy, performance, data integrity.

## 2. Test strategy (how big companies layer it)
| Layer | Question | Who owns it | Evidence |
|---|---|---|---|
| L0 Build health | Does the integrated build pass its own checks? | Build team CI; QA re-runs `npm run check` once per target | command output |
| L1 Requirements coverage | Is every requirement (V4 PRD, 173 V4+ rows) traced to a scenario and to a result? | Test Architect | `COVERAGE_MAP.csv` |
| L2 Journey E2E (hosted) | Does each persona complete each phase of use on the real preview + dev backend? | Journey lanes | Playwright runs, screenshots |
| L3 Exploratory | What do scripted tests miss? (tours, heuristics, charters) | Exploratory lanes | session notes + repro |
| L4 Adversarial | Can a user, parent, guest or attacker break privacy, money or access rules? | Security/Privacy lane | exploit attempts, results |
| L5 Non-functional | Accessible, fast, responsive, offline-tolerant, readable in Hindi? | A11y, Perf, Compat, Resilience, i18n lanes | axe, timings, viewport shots |
| L6 Data integrity | Do DB rules, RLS and migrations hold; does money add up? | Data lane | SQL read-backs |
| L7 Release gate | Is it safe to put in front of real users (go / no-go)? | Release Manager + independent verifier | launch criteria sheet |

Risk-based ordering: money (fees, UPI), child data and consent, access control and family/academy isolation, then daily-ops flows, then growth and polish.

## 3. Roles and handshakes (single writer per file; nobody grades their own work)
| Role | Output file (owner writes only this) | Hands to |
|---|---|---|
| QA Lead (Q18) | `QA_MASTER_PLAN.md`, `WAVES.md`, final report | founder, P125/P194 |
| Preflight engineer | `PREFLIGHT.md` (target SHA, preview READY, dev reachable, accounts present, flags) | everyone (gate: no preflight, no run) |
| Test Architect | `COVERAGE_MAP.csv`, `JOURNEY_MATRIX.csv`, `CHARTERS.csv` | Journey/Exploratory lanes |
| Journey lanes (per persona x phase) | `lanes/<id>/RESULTS.csv` + evidence | Verifier |
| Exploratory lanes | `lanes/<id>/SESSIONS.md` + defect drafts | Triage |
| Specialists (a11y, security/privacy, perf, compat, resilience, i18n, data) | `lanes/<id>/RESULTS.csv` | Verifier |
| Independent Verifier | `lanes/<id>/VERIFY.csv` (re-executes a sample + every FAIL and every claimed High) | Triage |
| Triage / Defect manager | `DEFECTS.csv` (dedupe, severity S1-S4, owner module) | build team intake |
| Release Manager | `RELEASE_CRITERIA.md` verdict | founder |
Handshake rules: (1) a lane starts only when `PREFLIGHT.md` says GO for its target; (2) a result row is final only when VERIFY has re-run it or marked it sampled-out; (3) a defect is filed once, by Triage, with repro, expected-before-run, evidence, build SHA; (4) fix retests are pinned to the build that contains the fix; (5) QA never edits product code, tests under `e2e/acceptance/**`, workflows or CODEOWNERS.

## 4. Phases of app usage (the journey axis every persona is walked through)
1 Discover and sign up -> 2 Onboard and first batch (aha) -> 3 Daily operations (Today, attendance, class notes, voice) -> 4 Feedback and parent communication -> 5 Money (fees, UPI, reminders) -> 6 Growth (page, share, FAQ, enquiry, trial, referral) -> 7 Long-term intelligence (insights, possibilities, plans, roadmap) -> 8 Account lifecycle (settings, language, export, delete, sign out) -> 9 Failure and recovery (offline, slow, errors, expired session, double submit).
Personas: Home tutor (solo coach), Academy owner, Academy staff (admin, coach), Parent (connected), Guest/visitor (public page, enquiry), Platform QA/support.
Surfaces: V4 (flag off) and V4+ (flag on: Today space, persona, studios, page editor, public page, FAQ, creative, possibilities, Hindi).

## 5. Waves
- **W0 Foundation (now):** preflight, coverage map, journey matrix, charters, risk register, lane plan. Read-only on product; writes only `testing/qa-program/`.
- **W1 Critical journeys + adversarial:** persona x phase E2E for phases 1-5 and 9, security/privacy red team, data integrity.
- **W2 V4+ and growth journeys, non-functional:** phases 6-8, accessibility, performance, compatibility, resilience, Hindi.
- **W3 Exploratory bug bash + fix retests:** charter sessions, retest every defect fix pinned to its build.
- **W4 Release gate:** independent re-verification, launch-criteria sheet, go/no-go for the founder (never claims "ready for production": AGENTS.md section 6).
Each wave ends with a verifier pass and a scoreboard line in `testing/QA_SESSION_STATE.md`.

## 6. Entry and exit criteria
- Entry (per wave): target SHA fixed and preview READY for that SHA; dev backend reachable; accounts available; lane files disjoint.
- Exit: every planned row has a status; every FAIL has a filed defect; every S1/S2 re-verified by a second agent; coverage map shows no requirement with zero scenarios (or a recorded reason).
- Launch criteria (W4): no open S1; no open S2 in money, child-data, access control; a11y blocking issues 0; privacy audit clean; V4 locked acceptance tests green; founder-owned items listed (real push, native Hindi review, consent text legal review).

## 7. Operating rules
Cloud only. Lane agents use the standing model setting (Sonnet 5.5, medium). At most 2 agents run at once per workflow, so waves are queued; usage limits stop work (seen 14 Dec): every lane writes results incrementally so a resume loses nothing. No scheduler. Test accounts and data are fictional and run-scoped; no passwords or secrets in the repository.

## 8. Decisions taken at W0 close (Q18, 16 Dec 2026, recommended options; reversible)
1. **W1 target** = `MM/development` @ 2182887143 (preview `dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ` READY, SHA verified). Reason: it is the release lineage (V4 + V4+ behind the flag) and the only tip with a READY preview; `v4plus/development` is 26 commits ahead and will be synced into MM, so W3 retests re-pin to the newer MM tip. Every lane header carries its SHA.
2. **Accounts**: lanes use run-scoped fictional accounts `qa-q67-*@example.test` provisioned by Q67 on `parentplus-dev` through SQL (bcrypt), credentials kept outside the repository; the 7 founder seed accounts are read-only for QA (no writes); one account is never shared by two lanes that write.
3. **Defect intake**: the 8 Dec founder freeze is superseded by the V4+ build; defects go to `DEFECTS.csv` (Triage) and are sent in one batch per wave to the current build orchestrator; S1/S2 are sent at once.
4. **Order under limited capacity**: Q67, red team Q78-Q81, Q68, Q71, Q73, Q76, then the rest of W1.
5. **Not cleared by QA** (founder or external): real push, native Hindi review, legal consent text, qualified-coach sign-off, real devices, production.
