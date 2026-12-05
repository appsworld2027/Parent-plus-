# V7 screens vs v4 prototype (author evidence, 5 Dec 2026, P54; NOT an independent review)
Prototype captures: `v4-*.png` from `coach-plus-prototype-v4.html` (412x915, fictional data). App captures: `app-*.png` from `e2e/v7-screens.spec.ts` (local Chromium, test backend).

| View | v4 | App | Result |
|---|---|---|---|
| talk | `v4-talk.png` | `app-talk.png` | PARTIAL. Same four questions, same hint, "Your own words" box, "Next question". Differences: v4 has its own screen titled "Tell us how you teach" with "question 1 of 4", a "Record answer" button (voice, lane P38), "Skip" and "I would rather start from a sample"; the app shows the step inside the batch page and also shows "Draft my path" and "Back" at question 1. |
| paths | `v4-paths.png` | `app-paths.png` | CAPTURED, side by side comparison not written up. |
| card | `v4-card.png` | NOT RUN | The monthly card sits on the student profile; no fixture flow written yet. |
| camp | `v4-camp.png` | NOT RUN | `WorkshopsSection` is not mounted on any screen yet (Today/more is P52's). |
Do not read this as "screenshots match v4": G7 needs the differences above closed or accepted by the founder, then a fresh reviewer.
