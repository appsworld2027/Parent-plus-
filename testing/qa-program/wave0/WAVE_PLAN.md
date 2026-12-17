# Wave plan W1-W3 (Test Architect, 16 Dec 2026)

Inputs: `PREFLIGHT.md`, `COVERAGE_V4(_NOTES)`, `COVERAGE_V4PLUS(_NOTES)`, `RISK_REGISTER.csv` (+`RISK_NOTES.md`), `QA_MASTER_PLAN.md`. Plan files in this folder: `JOURNEY_MATRIX.csv` (110 cells: 72 planned, 38 NOT APPLICABLE with reason), `CHARTERS.csv` (55), `ADVERSARIAL_PLAN.csv` (50), `NONFUNCTIONAL_PLAN.csv` (33), `LANES.csv` (49 lanes, Q67 to Q115). All rows derive from repo sources cited per row; priorities P0 money/child data/access, P1 daily ops, P2 growth/polish.

## What runs first, and why (risk order)
1. **Q67 setup probe (gate for everything).** PREFLIGHT says authenticated journeys are BLOCKED: no run-scoped accounts exist for SHA `2182887143`, seed accounts are unverified, 8 hosted-headless checks already FAIL, and the target lacks 23 newer v4plus commits. Decide the target SHA first; every later lane header carries that SHA.
2. **W1 (money, child data, access, daily ops; 19 lanes with setup, verifiers and triage):** V4 journeys phases 1-5 and 9 (Q68-Q72), V4+ P0 cells (child feedback, simulator-must-not-touch-fees, public page, consent; Q73-Q77), 4 red-team lanes (Q78-Q81: draft leakage, family/academy isolation, RLS via RPC, fee tampering, role escalation, injection, unicode), and resilience/data (Q82). Reason: R-001, R-005, R-007, R-008, R-027 (fix wave 7-8 Dec never retested) and the privacy rules in A8 carry the highest harm. Verifiers Q83/Q84, triage Q85.
3. **W2 (18 lanes incl. verifiers):** V4 growth, reports, lifecycle (phases 6-8), remaining V4+ cells, accessibility, performance and compatibility, i18n, privacy/money exploratory charters. Starts only after Q85 triage so known W1 defects are not re-reported.
4. **W3 (12 lanes):** exploratory bug bash (remaining charters), P2 V4+ insight cells, fix retests pinned to the build with each fix (Q110).
W4 (release gate) is out of scope here; items QA cannot clear are listed below.

## Entry and exit per wave
| Wave | Entry | Exit |
|---|---|---|
| W1 | `PREFLIGHT.md` GO for chosen SHA; Q67 done; run-scoped accounts exist; sign-in probe of seed accounts recorded | Every planned row has a status; every FAIL has a verified repro; Q83/Q84 re-ran every FAIL and claimed S1/S2; Q85 wrote `DEFECTS.csv`; scoreboard line in `testing/QA_SESSION_STATE.md` |
| W2 | W1 exit; same or newer SHA with fixes noted | Same, plus a11y/perf numbers against the criteria in `NONFUNCTIONAL_PLAN.csv`; coverage map shows no requirement with zero scenarios or a recorded reason |
| W3 | W2 exit | Charters run with notes; each fixed defect retested on the build that contains it; no S1 open, no S2 open in money, child data, access (launch criteria in `QA_MASTER_PLAN.md` section 6) |

## What the founder (or P125) must supply
- Target SHA decision and approval of a fresh `qa-hosted-write-journeys` request for it (creates run-scoped accounts; none exist for `2182887143`).
- Confirmation that the 7 seed accounts exist (sign-in probe) and a way for lanes to sign in without passwords being stored.
- Decision on the 8 Dec founder freeze: where do new defects go (R-058)? Decision on short signed links (R-006) and public-page indexing (R-052).
- Real devices, real push, native Hindi review, legal consent text, qualified-coach sign-off, production items: BLOCKED in the launch sheet (R-055, R-060 to R-067; NF-18, NF-30). QA cannot clear these.

## Honest limits
- **Capacity:** at most 2 agents at once and usage windows stop work (seen 14 Dec). 49 lanes is about 25 sequential rounds of two agents, so W1 alone is about 10 rounds. Lanes are 30-110 rows and write after every row so a stop loses nothing. If capacity is short, run in this order: Q67, Q78-Q81 (red team), Q68, Q71, Q73, Q76, then the rest of W1.
- **Row counts are estimates** (journey cell = 2 x steps + 4; attack = 4; non-functional check = 6; charter = 8), not commitments.
- **Journey-level evidence is absent:** the matrix lists feature-level scenarios, but no cross-module hosted journey run exists for V4 since 7 Dec or for flag-on V4+ ever (the preview had the flag off). Statuses of past runs do not transfer to the current SHA.
- **Hosted data and tooling:** parentplus-dev only, fictional run-scoped data, no real money (UPI link is checked as a URL only), no real push or WhatsApp. Only Chromium is installed; WebKit and real devices are BLOCKED unless installed. Recovery mail to example.test addresses is refused by dev auth (17 rows BLOCKED). Whether the sandbox can reach Supabase REST is not yet probed (earlier note: 403); red-team REST lanes must probe first or record BLOCKED.
- **Heuristics:** persona, phase and risk tags in the coverage files are judgement; V4+ wave placement puts P0 cells in W1 (earlier than the master plan's W2) because privacy and money outrank the wave labels.
- The flag is per coach; staff-coach accounts with flag on are not in the seed (NOT VERIFIED), so J-AS-1/3-V4+ may be BLOCKED until an account is seeded.
