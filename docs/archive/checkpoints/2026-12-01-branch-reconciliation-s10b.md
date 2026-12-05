# Branch reconciliation register (30 Nov to 1 Dec 2026, session 10, part 2)
Parent for all rows: `MM/development`. No branch deleted (proxy ignores deletes; founder authorization needed). `main` not touched.
| Branch | Parent / start SHA | Purpose | PR | Reviewed | Tests | Status |
|---|---|---|---|---|---|---|
| ai/g7-staff-roles-b1 | MM/development 15fc9fc | G7 step 1 read-only assistant | #70 | independent fresh-agent review | CI 9/9 green; post-merge check green | MERGED b4cfed7 |
| ai/g7-def-b1 | MM/development da993a6 | DEF-B1 assistant saves first marks only (D-15) | #75 | independent fresh-agent review (approve) | check green, 8/9 CI; `contract-lock` red because existing assertions were changed on purpose (needs independent review per the check; review done, recorded in the checkpoint; MM/development has no required checks) | MERGED 3dc11e4 |
| ai/g7-staff-roles-b2 | MM/development f09a898 (merged MM/development twice: PR #71, PR #75) | G7 step 2 invite by link | #72 | independent fresh-agent review (approve with fixes, fixed) | CI 9/9 green on 7a62150; post-merge `npm run check` green (128 files / 1450 tests; 29 component files / 289) | MERGED 87bec4a |
| main | e239276 | - | - | - | - | not touched; release needs founder /approve |
Earlier branches: unchanged, see `2026-11-30-branch-reconciliation.md` and `-s10.md`. 8 earlier merged branches still await deletion by the founder; `p0/private-ai-org-connectivity` PRESERVED by founder decision.
