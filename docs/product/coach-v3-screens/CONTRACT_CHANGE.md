# Contract change: Post and Fees screen titles (1 Dec 2026)
Authority: founder said "Go ahead with recommendations" in chat on 1 Dec 2026 after the question "open the contract PR for the Post and Fees titles?" (recommended: yes). Oracle: prototype V3 (Post update, Fees). Only the heading text asserted by these locked tests changed; no other step, wait or assertion.
| File | Line (approx) | Old | New |
|---|---|---|---|
| e2e/acceptance/coach-needs-you.spec.ts | 116, 119 | "Feedback for parents" | "Post update" |
| e2e/acceptance/coach-needs-you-fees-overdue.spec.ts | 179 | heading "Fees overview" | "Fees" |
| e2e/acceptance/coach-needs-you-fees-overdue.spec.ts | 318 | heading "Feedback for parents" | "Post update" |
| e2e/acceptance/coach-spotlight.spec.ts | 136, 139 | "Feedback for parents" | "Post update" |
Non-locked specs updated the same way: e2e/fees.spec.ts, e2e/coach-priority.spec.ts, e2e/coach-workflows.spec.ts.
Shown failing first: 14 failed with new assertions and old app; 63 passed after src/observations/ObservationsScreen.tsx and src/fees/FeesScreen.tsx changed.
