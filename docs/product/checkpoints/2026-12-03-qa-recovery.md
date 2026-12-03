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
