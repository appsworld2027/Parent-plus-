# Track H checkpoint: UI parity compare (Quinn), 1 Dec 2026

| Field | Value |
|---|---|
| Branch | `ai/ui-parity-compare-screens` |
| Immediate parent | `MM/development` |
| Start SHA | `84cbcd222cc84f7e045a451d4436b15efc975513` |
| Purpose | Documentation only: V3 vs current screen comparison (Schedule, Post, Students, Student profile, Fees, Invoice, Menu), `GAPS.md` rows and `BUILD_LIST.md`. |
| Intended destination | `MM/development` (PR or merge not opened by this track; left to the coordinator). Status: IN PROGRESS until merged and verified. |

Changed: `e2e/ui-parity-compare.spec.ts` (new, capture only, guarded by `if(process.env.UI_PARITY)`, no skip/only, no assertions), PNG pairs under `docs/product/coach-plus/ui-parity/{v3,current}/cmp-*.png`, `GAPS.md`, `BUILD_LIST.md`. Not touched: `src/**`, `e2e/acceptance/**`, `.github/**`, `.ai-org/**`, CODEOWNERS.

Ran: `UI_PARITY=1 npx playwright test e2e/ui-parity-compare.spec.ts --workers=1` (3 passed). Not run: typecheck (no TypeScript in app touched; new spec not type-checked separately), `npm run check`, pixel diff, V3 interaction replay, independent review (pending).
Used: verification-before-completion.
