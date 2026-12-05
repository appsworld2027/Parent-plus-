# Branch reconciliation register (30 Nov 2026, session 10)
Parent: `MM/development`. No branch deleted. Earlier branches are unchanged from `2026-11-30-branch-reconciliation.md`.
| Branch | Parent | Start SHA | Purpose | PR | Reviewed | Tests | Status |
|---|---|---|---|---|---|---|---|
| ai/g7-staff-roles-b1 | MM/development | 15fc9fc | G7 step 1 read-only assistant | #70 (base MM/development) | independent fresh-agent review, fixes applied | npm run check green before and after (123 files / 1397 tests; 29 component files / 279) | MERGED b4cfed7 (merge commit, head 2d6b74b; all 9 CI checks success on that head; post-merge `npm run check` green: 123 files / 1397 tests, 29 component files / 279). First CI run failed 14 sign-in e2e specs because the new gate called an RPC the e2e fixture did not know; fixed in `e2e/support/backend.ts`, no locked test edited. Branch not deleted (proxy ignores deletes; founder authorization needed). |
| main | - | e239276 | - | - | - | - | not touched; release needs founder /approve |
