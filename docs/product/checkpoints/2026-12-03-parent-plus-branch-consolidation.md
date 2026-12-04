# Parent Plus branch consolidation

Destination: `qa/consolidated-20261203`. Starting point: `MM/development` at `c38c2e74be1e88c0fa7c16579037942036c5e5d4`. Protected out of scope: `main` at `fa6e885870f31149bc0db1ef9b5cc6e0b659161d` and `MM/development`. Purpose: isolated integration; no release, workflow changes, database writes or deployment requested.

| Source | Reviewed tip | Consolidation disposition |
|---|---|---|
| `ChatGPT/Coach-Plus-Product-QA-20261202` | `40654e49e9eed68dd8a3ca2cd9b6ee23af348afe` | Already in the development baseline |
| `ChatGPT/coach-plus-comprehensive-qa` | `68b85ed4d56c3481b38c13e0d2d4df72ce84f614` | Merged with all source ancestry retained |
| `chatgpt-qa-checkpoint-20261203` | `f62882d5d1ec0fd2ec8ad93064507ab9085016cc` | Already in the development baseline |
| `chatgpt-qa-lab-product-fix-20261203` | `e604955eed6405dc89f9f4340fd27bde9cb71efd` | Already in the development baseline |
| `chatgpt-qa-lab-unblock-20261203` | `0b67ec196f98f717c24bc8a98e5596df0ced7776` | Merged with all source ancestry retained |
| `chatgpt-qa-preview-status-sync-20261203` | `1d2c47bc443855a6bf3f9dddffdfd1333d17813c` | Already in the development baseline |
| `governance/zero-unmerged-branch-policy-20261203` | `467246c0799f7ed166388af27a3f5c4f7330bb7c` | Held: draft protected workflow proposal in PR #128 |
| `qa/browserless-blocker-remediation-20261203` | `8f0d6d1976a0745bc7fcd82a06575cc69d519432` | Merged with all source ancestry retained |
| `qa/coach-keyboard-contract-20261203` | `31b7b5e33da37f44ebe68bc23b79476185874475` | Held: Contract Lock failed in PR #137; no bypass |
| `qa/fictional-auth-write-journeys` | `34813541d8b39ca4ee9708be9faf9d4addd4f925` | Already in the development baseline |
| `qa/headless-hosted-2026-12-03` | `ef4e5b957512ad74467d7371effdb17526bee246` | Merged historical history and evidence; current QA runtime and documentation authoritative |
| `qa/local-fixture-cleanup-precheck-20261203` | `43e4b0f45b953d301608dc2cc8a750b6c7022676` | Merged with all source ancestry retained |
| `qa/post-merge-preview-discovery-2026-12-03` | `8be8fe1d663f0dc1fa1bf996b55a0f58bd3413d2` | Merged historical history and evidence; current QA runtime and documentation authoritative |
| `qa/reports` | `d65b671735a6924768e94d1f2c3bf3ca372f28e0` | Snapshot included; keep live archive branch used by development workflows |
| `qa/staff-linked-family-preflight-20261203` | `bc7964ad9433fc65b07d298e7c6bb861ebb93c2b` | Merged with all source ancestry retained |
| `qa/vercel-browser-suite-2026-12-02` | `fed976c2c1ccdbe0597a46581bdbd9b9117a80ec` | Held: PR #123 includes protected workflows and a production-bound default |
| `qa/vercel-real-browser-tests-2026-12-02` | `9e2583412d4d023b7037b0c880e65748593a84af` | Held: PR #125 has a Playwright spec hard-coded to the production host |

The two old hosted QA branches conflict with current scripts and evidence tracking. The consolidated branch retains the newer development CI, fail-closed preview checks, test assertions, report generators, blocker register, and active session checkpoint; the earlier versions remain recoverable in Git history. Only their non-overlapping historical evidence is brought forward as files.

This is a candidate, not a release. Deletion is gated on remote exact-head ancestry, review, and applicable validation; deployed or automation-owned branches must not be removed while actively referenced. No source refs are deleted by this checkpoint.

## Follow-up: legacy QA ports for review

The review branch starts from consolidated commit `a4155703baa7bb2639d222b0af19580a62f7c676`.
It integrates the historical #123 and #125 tips into its ancestry and ports the
useful assertions to a local-only Playwright config. The older production
Vercel workflows are not activated, the current full validation workflow is
unchanged, and the current single-class fixture fix takes precedence.
The formerly production-only visibility check now verifies the feature flag
off in a disposable loopback build while retaining its UI and zero-read assertions;
this does not certify production behavior. Local service migration guards
pin the 14-migration core profile and refuse unknown source migrations.
Retain the two source refs while their original PRs are open.

Do not treat this review branch as merged until its integration PR checks and
review are complete. The live `qa/reports` ref and both excluded branches remain untouched.
