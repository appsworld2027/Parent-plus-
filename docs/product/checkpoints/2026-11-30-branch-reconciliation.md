# Branch reconciliation register (30 Nov 2026, session 9)
Parent for all rows: `MM/development` (integration branch). Status at MM/development 4eff355. No branch was deleted.
| Branch | Parent | PR | Code reviewed | Tests | Status |
|---|---|---|---|---|---|
| ccr-cde0653d-t3jcxg (G10 work) | MM/development | none (direct, MM rule) | independent review | check green | MERGED (8da16b5, then 4eff355 synced) |
| ccr-9bfe59cf-jvbola | MM/development | none | yes (docs + 1 test line) | check green | MERGED; conflict in tests/security-hardening-candidate.test.ts: both sides fixed the same IST flake, kept MM/development's version |
| ccr-cde5673c-yc6sdr | MM/development | #69 targets `main` | yes (G8/G9 first build) | check green | MERGED into MM/development; conflicts: DATABASE_CHANGES.md and SESSION_STATE.md kept newer MM text; DataRequestsCard.tsx kept request recording plus the new scope wording. PR #69 still targets main (needs founder /approve at release) |
| maintenance/avoid-duplicate-dev-validation-20261129 | MM/development | none | yes | merge adds nothing | ALREADY INTEGRATED (content identical; squashed into main) |
| maintenance/consolidate-parent-plus-actions-20261129 | MM/development | none | yes | merge adds nothing | ALREADY INTEGRATED (same) |
| maintenance/cancel-stale-validation-runs-20261129 | MM/development | #63 open, checks green | yes (+3 lines in checks.yml) | CI green | BLOCKED: editing .github/workflows; my merge of PR #63 was denied by the session's permission classifier. Next: founder or an authorised session merges #63 |
| p0/private-ai-org-connectivity | MM/development | #52 CLOSED unmerged | yes | not run | BLOCKED: would pin agent workflows to AI Org revision c6b024a, switch NVIDIA to Groq secrets, gate agents on `repository.private == true` (repo is public) and change `.ai-org/manifest.json`. Closed PR #52 suggests it was rejected. AGENTS.md conflicts. Needs a founder decision |
| claude/modest-bardeen-kij990, ccr-063802b9-gii6mc, ccr-aa6f11ff-6xbrab, claude/zen-tesla-8avtnz, docs/rearrange, governance/zero-unmerged-branches-* | MM/development | - | - | - | ALREADY INTEGRATED (0 commits ahead) |
| main | - | #64 MM/development to main open | - | - | not touched; release needs founder /approve |
