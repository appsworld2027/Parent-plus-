# Parent Plus QA recovery checkpoint — 3 Dec 2026

**Status:** IN PROGRESS — infrastructure recovery, not a testing restart or launch sign-off  
**Objective:** remove the blockers that prevented reliable full Parent Plus / Coach Plus testing, then resume Smoke → P0 → P1 → P2 in dependency order.  
**Repository:** `appsworld2027/Parent-plus-`  
**Working branch:** `qa/headless-hosted-2026-12-03`  
**PR:** #126 → `MM/development`  
**Parent branch tip verified:** `b8108803d0847a95c293b63f1a0f0d99f76c4cea`  
**QA branch tip at inspection:** `560c172fc46dee21a91cc1104f54bc80996de4b2`  
**Branch comparison:** QA branch is 26 commits ahead and 0 behind current `MM/development`; the QA-only diff contains workflow, runner, report, blocker-register and evidence files, not application source files. The branch is already synchronized with the current parent; do not create a redundant sync PR.

## Authoritative testing rules

- `testing/test-pack/README.md` on `MM/development` (2 Dec founder direction): Vercel web preview is the primary functional interface; use only `parentplus-dev` (`zcgcnycnanqkbdlwojln)); fictional run-owned records only; preserve unrelated records; exact deployment SHA must be recorded separately from branch and harness SHAs.
- Test order: preflight and fixtures → Smoke → P0 → P1 → P2, with dependency-ordered journeys and workbook scenario/data IDs. Only evidence-backed PASS; otherwise FAIL, BLOCKED or NOT RUN with reasons.
- Security, load and 100-request probes must run only on local/disposable backends. Do not send real messages or payments. Never use production or APVerse.
- `AGENTS.md` and `BRANCH_MANAGEMENT.md`: zero-unmerged-branch policy; no force push or branch deletion; integrate into `MM/development` and verify post-merge checks. No production promotion.
- Coach Plus source authority is the latest prototype and explicit founder decisions, then reconciled requirements; the short uploaded “Coach Plus All Journeys v3” note is a cover summary, not a replacement for the full repository prototype/baseline.

## Verified baseline

1. **Supabase development project**
   - `parentplus-dev` is `ACTIVE_HEALTHY`.
   - Current `MM/development/config/public-client.json` points to this exact project.
   - All inventoried public tables have RLS enabled. Private admin tables are in `coach_private`; their access must be assessed separately.
   - Existing dev data is present and must be preserved. No `QA-%` academy, family, student or batch fixtures currently exist.
   - `public.qa_cleanup_parent_plus_run(uuid, uuid, uuid, uuid, uuid)` is installed as SECURITY DEFINER, executable by `service_role` only; not executable by `authenticated` or `anon`. This is suitable for run-owned cleanup after its ownership guards and dependent-row order are respected.
   - No database writes or migrations were performed in this checkpoint.
2. **Supabase advisory debt (not changed here)**
   - Warnings include two anon-executable SECURITY DEFINER RPCs, leaked-password protection disabled, authenticated SECURITY DEFINER RPC findings, RLS init-plan performance findings and two multiple-permissive-policy findings. These are recorded as separate security/performance debt; no broad security changes were made as part of QA unblocking.
3. **Vercel deployment freshness**
   - Latest available `MM/development` preview inspected: `c03beb8583ee36f62bdb06ebfa57b31ac2fd02d3`.
   - Current `MM/development` tip is `b8108803d0847a95c293b63f1a0f0d99f76c4cea`; GitHub compare reports the current branch is 134 commits ahead of that deployed SHA. The existing preview is therefore stale and cannot certify the current app.
   - No Vercel preview exists for the QA branch at the time of inspection. A fresh preview matching the QA branch or post-merge `MM/development` commit is required.
4. **CI evidence**
   - Contract lock and protected-path checks passed on PR #126.
   - AppsWorld AI Organization adapter passed.
   - Hosted headless run was waiting for a preview matching the QA PR SHA; this is the wrong trigger for a QA tooling PR because Vercel deploys the application branch, not arbitrary QA branches by default.
   - QA lab browser journey and full-validation E2E jobs were still running when last checked. Their final results must be retrieved before merge/readiness claims.
5. **Canonical scope**
   - Test-pack README describes 2,358 canonical scenarios and 2,750 test-data rows. The earlier public-entry run is not full journey coverage.
   - Previous Auth proof runs established real hosted Coach and Parent password sign-in, fresh onboarding screen and run-owned Auth cleanup. Staff/assistant, full relational fixtures, recovery/invitation and cross-role journeys remain unproven.

## Changes made in this recovery

- Corrected escaped shell interpolation in the preview-wait script and escaped GitHub expressions in the hosted QA workflow (commit `560c172` includes those changes).
- Updated the hosted workflow so PR checks do not wait for a Vercel deployment that does not exist for the QA tooling PR; hosted execution is reserved for deployable development commits or explicit manual dispatch (workflow change commit `8af8e6a`).
- No application source, locked acceptance tests, production configuration, real data, or production deployment was changed.

## Remaining blockers and next actions

1. Finish the workflow trigger adjustment so QA-branch pushes can be tested against a manually created **preview-only** deployment, while PR events remain non-blocking. Keep the normal post-merge `MM/development` push path.
2. Build a fresh Vercel preview for the exact current QA branch commit (or post-merge `MM/development` SHA); verify the deployment SHA and its public client config point to `parentplus-dev`. Never fall back to production alias or older preview for certification.
3. Retrieve final results for GitHub runs `47033249583`, `47033249603` and `47033249630`; investigate actual failures, do not treat cancelled or pending work as PASS.
4. Verify the Auth proof workflow's secure DEV-only provisioning and cleanup; expand role coverage to a second Coach and supported Staff/Assistant. Do not expose credentials in logs or reports.
5. Create unique run-owned Coach, second Coach, Parent and supported Staff fixtures, then relational academy/family, child/student, batch, enrolment, schedule, attendance, feedback and fee records. Keep prerequisites until dependent scenarios finish; cleanup only IDs owned by that run.
6. Verify cross-role and cross-academy isolation, parent approval/link lifecycle, recovery/invitation flows and no real outbound communications.
7. Reconcile every workbook against canonical scenario and data IDs; produce dated XLSX, CSV, HTML and evidence. Then execute Smoke, P0, P1 and P2 by dependency, with independent QA review.
8. Merge PR #126 into `MM/development` only after required checks are green; verify the merge SHA and post-merge CI. No production deployment.

## Checkpoint discipline

- Work in bounded packets. After each packet, record branch/commit, evidence, PASS/FAIL/BLOCKED/NOT RUN, remaining dependencies and exact next action in this checkpoint or a dated addendum.
- Do not poll long-running jobs continuously. Start them, record run IDs, perform independent work, then check once at a milestone.
- Before ending or switching sessions, update `docs/product/SESSION_STATE.md` to point here and include the ready-to-paste resume prompt.
- Completion remains IN PROGRESS until the working branch is merged into its parent and post-merge verification succeeds.

## Resume prompt

“Continue Parent Plus QA recovery from `docs/product/checkpoints/2026-12-03-qa-recovery.md`. First verify the latest `MM/development` and QA branch SHAs, read this checkpoint and `testing/test-pack/README.md`, retrieve the final results for runs 47033249583, 47033249603 and 47033249630, then finish the Vercel preview trigger and fresh preview validation. Use only `parentplus-dev` and fictional run-owned data. Do not deploy to production. Keep checkpoints short and verify every write.”


## CP-02 update — post-merge verification and blocker recovery (3 Dec 2026, 11:xx IST)

### Integration outcome
- PR #126 is **MERGED** into `MM/development`; merge commit `f1b8fb24ed503f05ae046a0d092791b58e72c9b8`.
- All required PR checks on head `77cfc90f24868f9588229c8451ca2d63ac7e3ef5` passed: adapter, contract lock, full validation, QA lab, protected paths.
- Post-merge full validation `47039495099` passed.
- Post-merge DEV Auth provisioning API proof `47039495623`: auth-proof job passed; hosted-auth job blocked because GitHub Actions has no `VERCEL_TOKEN` secret.
- Post-merge hosted headless `47039495086`: blocked at the same missing secret before browser execution. Report generation produced a dated CSV/HTML/summary but XLSX generation failed because `openpyxl` was not installed in the always-run report step.
- Vercel has a READY deployment for the exact merge SHA: `parent-plus-varcel-owjsbbvgg-appsworld2027.vercel.app`, commit `f1b8fb24ed503f05ae046a0d092791b58e72c9b8`. Vercel connector reports READY. The GitHub workflow cannot discover it because no Vercel API token is configured in GitHub Actions.
- The earlier manually created QA-branch preview at `parent-plus-varcel-h79fmh36k-appsworld2027.vercel.app` was for commit `78a3f80110905ff1f4209ff9cc9c7460cd5067ab`, not the merged app SHA; it is not used as certification evidence.

### Corrective changes on MM/development
1. `scripts/wait-for-vercel-preview.sh` now queries the Vercel deployments API for an exact-SHA READY preview, with explicit non-production hostname validation. It requires `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, and project ID.
2. `.github/workflows/qa-hosted-headless.yml` and `.github/workflows/qa-dev-auth-proof.yml` now pass the Vercel token/team/project into that exact-SHA discovery.
3. `scripts/build-hosted-qa-report.mjs` no longer substitutes the production alias when preview discovery fails; it reports URL as UNVERIFIED.
4. Hosted report step installs pinned `openpyxl==3.1.5` within the always-run step so the XLSX export remains available even when preview discovery is blocked.

### Latest workflow check
- Current `MM/development` tip at checkpoint update: `64cedc211c425c3f13ad4660511b79af510627c2`.
- A new hosted run triggered by the preview-discovery changes; check its run status before any next integration action.
- Do not merge/rebase/force-push any QA branch as part of this packet; the PR integration itself is complete.

### Founder action required
GitHub Actions repository secret `VERCEL_TOKEN` is missing/empty. Add a scoped Vercel API token with read access to the Parent Plus Vercel project, as a GitHub Actions repository secret named exactly `VERCEL_TOKEN`. The team and project IDs are already set in the workflow. Do not paste the token into chat or commit it. Until the secret exists, the hosted browser suites correctly stop before browser execution; they must not fall back to the production alias.

### Dated evidence
- Hosted headless report archive: `testing/archive/2026-12-03/HEADLESS-47039495086-1/` on branch `qa/reports`.
- The report was corrected after the run: `CORRECTION.md` explicitly marks the run UNVERIFIED, 0 browser tests, 0 screenshots, 0 auth mutation requests, no production URL visited, and no Supabase mutations. Historical summary is superseded.
- This report branch is a purpose-built dated evidence archive, not an unfinished code branch. Keep it until reports are consolidated into the canonical reporting location.

### Exact next actions
1. Add GitHub Actions secret `VERCEL_TOKEN` (founder intervention required).
2. Confirm next push workflows discover exact-SHA READY preview `f1b8fb24...` (or newer SHA) and verify the deployed app config targets `parentplus-dev`.
3. Run hosted headless browser tests and real Coach/Parent Auth browser sign-in.
4. Inspect the dated XLSX, HTML, CSV, screenshots and result IDs; reconcile genuine defects and blockers.
5. Only then create/verify run-owned relational fixtures and expand complete role journeys; continue Smoke → P0 → P1 → P2.



---

## CP-03 — 3 December 2026: hosted QA, product fix and inventory reconciliation

### Merged changes

- PR #132 merged the exact-commit Vercel preview gate and safe report-builder fallback.
- PR #133 merged the Coach Fees accessible progressbar name, new regression assertion and corrected roster persona journey.
- PR #131 was closed as superseded by PR #133. PR #130's workflow changes are superseded by PR #132; its unique report-safety finding is preserved in the issue and current blocker overlay. Historical branches are retained, not deleted.

### Post-merge preview and QA

- Commit: `13b8520222e5da2c38eff577d32b3b492c5e04b9`
- Vercel preview: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Backend: `parentplus-dev` (`zcgcnycnanqkbdlwojln`)
- Hosted report: [HEADLESS-47053160898-1](https://github.com/appsworld2027/Parent-plus-/tree/qa/reports/testing/2026-12-03/HEADLESS-47053160898-1)
- Coach and Parent sign-in and Auth cleanup: PASS in workflow #47053160900; companion evidence is stored as `AUTH-PROOF.md` and `AUTH-PROOF.json` in the report folder.
- Hosted browser suite: 16 tests, 57 screenshots; 10 PASS, 1,815 BLOCKED, 533 NOT RUN. No app data writes were made.
- QA Lab: 19/20 on PR #133; one unchanged keyboard-heading assertion is pending independent review.
- Post-merge full validation #47053160897 completed successfully: 2,155/2,155 browserless tests passed (1 type check, 1,717 unit/in-memory DB, 437 component), 455 Playwright E2E passed with 3 skipped and 0 failed, workspace/Postgres concurrency passed, web and Android exports passed, and the prototype trace verified 54/54 with 0 problems.

### New blocker: workbook inventory is not reconciled

- 80 feature workbooks / 2972 workbook scenarios versus 2358 master scenarios.
- 35 MATCH, 45 MISMATCH, 2 missing workbooks.
- 679 workbook-only scenario IDs and 65 master-only scenario IDs.
- The 55-feature builder catalogue does not account for all source folders. 27 source folders are outside it; 11 are referenced by the 54-step prototype trace and 16 require supplemental scope review.
- Two catalogue features lack source/workbooks: `coach-plus-child-card` and `coach-plus-trial-waitlist`. Legacy slice candidates are `child-card` and `trial-requests`; validate rather than assuming IDs match.
- Full crosswalk: `testing/archive/FEATURE-SCOPE-CROSSWALK.csv`; analysis: `testing/archive/QA-WORKBOOK-RECONCILIATION.md`.

### Dev data safety

- Supabase dev project healthy; RLS enabled; no records changed.
- Cleanup RPC `qa_cleanup_parent_plus_run` is SECURITY DEFINER and service_role-only. It validates run-owned QA email/name prefixes and deletes academy/family-linked data; Auth users are deleted separately after RPC cleanup.
- Full write-enabled browser journeys must call and verify this cleanup before broader data seeding.

### Next

1. Merge this checkpoint and close PR #130 as superseded after preserving its unique QA-16 finding.
2. Reconcile the 26 unrecognised source folders and two missing feature sources against the approved V3 prototype and requirements.
3. Rebuild master scenarios and workbooks with zero mismatches, preserving expected results and existing observations.
4. Add a run-scoped write-enabled hosted journey using the cleanup RPC; execute Smoke/P0, then P1/P2.
5. Combine Auth proof and scenario results in one report without counting supplemental checks as canonical scenarios.
