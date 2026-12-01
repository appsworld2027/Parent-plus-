# Feature Contract (DRAFT, not built): Coach Plus G10 — restyle the Coach workspace

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted 30 Nov 2026 under founder direction; not separately approved. Status: **BUILT 30 Nov 2026, option B** (RS-1..RS-5 below; evidence in `SCENARIOS.csv`).

## Finding (evidence)
- The Coach Plus prototype (`docs/product/coach-plus/prototype/src/0.css`) keeps the same dark base as the app (`#0c1722`, `#132231`, `#24384a`, text `#f9fbfd`) and softens only the accents: sun `#F2D58A` (app `#FFD23F`), rose `#F1B9C7` (`#FF5D8F`), mint `#AEDFC8` (`#2EE6A6`), grape `#CDBBEB` (`#A27BFF`), tangerine `#F5C6A2` (`#FF8A3D`), plus blue `#B2D4F0`; font Inter (app: Bricolage). White primary buttons with black text are the same.
- `src/ui/prototypeTheme.ts` `prototypeColors` is one shared object imported by 65 files used by BOTH Coach and Parent, and `StyleSheet.create` captures values at load. Changing the accents there would also change the Parent (Aurora) look, which the build plan says to keep.

## Options and recommendation (reversible)
| Option | Effect | Risk |
|---|---|---|
| A. Edit `prototypeColors` accents globally | Coach matches prototype; Parent changes too | Breaks VIS-03 and the "keep Parent look" rule |
| B. Recommended: introduce `coachColors` (same keys, pastel accents) and a `useTheme()` hook, migrate coach-only files in batches (Today, Roster, Classes, Fees, Support cards), keep Parent files on `prototypeColors`; then replace VIS-01/02/04 coach expectations in `e2e/prototype-visuals.spec.ts` with Coach Plus values | Parent untouched; each batch is a small diff | Medium: 65 files to triage; needs browser screenshots to verify, which this cloud session has not run |
| C. Leave as is | Zero risk | Visual gap to prototype stays |

## Criteria (to map to tests before building)
RS-1 coach screens use the pastel accent values above; RS-2 parent screens render byte-identical to before; RS-3 contrast of text on every accent meets WCAG AA (checked by a unit test on the palette); RS-4 VIS-01/02/04 updated for Coach Plus, VIS-03 unchanged and passing; RS-5 no layout change.


## Build notes
RS-1/RS-3 `tests/component/coach-palette.test.tsx`; RS-2 same file (14 Parent/shared files never import `coachColors`) plus VIS-03; RS-4 `e2e/prototype-visuals.spec.ts`; RS-5 only imports and the Today stat colours changed. Shared UI (ConfirmDialog, SelectField, ActionFeedback, Typography) holds no accent colours, so it needed no change.
Independent review (fresh agent, ran tsc, vitest, component, Playwright VIS-01..04 and a mutation of `sun`): no blocking defects. Notes: `src/parent/ParentConnectionApprovals.tsx` sits in `src/parent/` but is rendered only on the Coach side, so it moved to `coachColors`; `ThemeProvider`/`useTheme` have no consumers yet (ready for shared components); the contract's "Inter" font is unchanged (RS-5).
