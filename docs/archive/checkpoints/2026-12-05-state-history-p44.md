# History folded out of SESSION_STATE.md (P44, 5 Dec 2026)

## 7. Last milestone: documentation framework (merged, PR #179)
One rulebook (`AGENTS.md`, rules A1 to A14), one index (`docs/README.md`), one live record (this file), drift check `npm run check:docs`. Markdown files 532 to 444; checkpoints 71 to 6. Combined check on `MM/development`: 1,794 unit and 457 component tests passed, 0 docs problems; e2e and hosted checks NOT RUN. Fresh-session review of the framework: 8 of 11 questions clear, 3 gaps fixed. Not verified: how ChatGPT and Claude.ai behave with the paste route.

| P30 | Closed | ↳ `Closed \| P30 \| V4 test author` | Independent tests: S-01 to S-46 specs, REGISTER, eval set, G1 and G2 checks | PR #183 merged (34e9e16) |
| P32 | Closed | ↳ `Closed \| P32 \| QA hosted spec repair` | Safe hosted write-journey spec repair without the workflow edit | PR #187 MERGED b868832; hosted run NOT RUN (needs hosted secrets) |
| P33 | Closed | ↳ `Closed \| P33 \| G2 voice gate review` | Independent G2 review: verdict FAIL (14 strict cases) | child of P28; read-only; fresh re-review needed after P35 |
| P34 | Closed | ↳ `Closed \| P34 \| Shared contracts lane` | Typed contracts in `src/contracts/` (phase 1b) | child of P28; PRs #188 and #190 merged; owns src/contracts, tests/contracts-* |
| P37 | Closed | ↳ `Closed \| P37 \| G2 voice re-review` | Independent G2 re-review of c42ce8d: verdict FAIL (retention, push, orphan audio, ogg, per-child note; shell Needs-you row) | child of P28; read-only; a NEW reviewer must re-review after P38 |
