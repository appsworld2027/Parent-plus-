# Checkpoint: visual audit S2 fixes (lane P246)

Branch `claude/fix-visual-s2`; parent `v4plus/development`; starting SHA 01a1752e; purpose: QA visual audit S2 items; destination: PR into `v4plus/development` (not merged by this lane).

| Item | Result |
|---|---|
| V1-03 Safety notes contrast | Fixed. Dark text on the cream card (`SAFETY_CARD_COLORS`), WCAG AA test in `tests/component/visual-s2-contrast.test.tsx`. |
| V1-04 enquiry labels | Fixed. Visible label above each box, tied with `aria-labelledby`. |
| V1-02 / QA-DEF-6308 slug link | Already fixed by #622 (default-on lock). Regression test added; no code change. The hosted preview still needs a redeploy and a retest by QA (NOT RUN here). |
| V2-37 guest errors | Fixed. One message plus Try again (when the load failed) and Go to home. |
| V2-13 Post tab | Fixed. A line explains loading and the no-batch case. |
| V2-14 save wait message | Fixed. Shown once (inline repeat skipped); a busy flag that never reports back releases after 20 s (`src/ui/saveGuard.ts`). A save still in flight blocks leaving; `e2e/fees.spec.ts` (not acceptance) keeps passing in spirit. |

NOT RUN: Playwright e2e, hosted preview retest, screenshots.
