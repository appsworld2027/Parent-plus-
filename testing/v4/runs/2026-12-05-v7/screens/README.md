# V7 screens vs v4 prototype (author evidence, 5 Dec 2026, P54; NOT an independent review)
Prototype captures: `v4-*.png` from `coach-plus-prototype-v4.html` (412x915, fictional data). App captures: `app-*.png` from `e2e/v7-screens.spec.ts` (local Chromium, test backend).

| View | v4 | App | Result |
|---|---|---|---|
| talk | `v4-talk.png` | `app-talk.png` | CLOSER, still PARTIAL. Now matches: title "Tell us how you teach", "Question n of 4", hint, four questions, Next question, Skip, "I would rather start from a sample" (v4 sample list with the not-reviewed note, e2e S-05 v4). Remaining differences: the app shows the step inside the batch page, not its own screen; "Draft my path" and "Back" show at every question; "Record answer" is hidden until voice exists (lane P38, PROVISIONAL, 5 Dec 2026). |
| paths | `v4-paths.png` | `app-paths.png` | CAPTURED, side by side comparison not written up. |
| card | `v4-card.png` | NOT RUN | The monthly card sits on the student profile; no fixture flow written yet. |
| camp | `v4-camp.png` | NOT RUN | `WorkshopsSection` is not mounted on any screen yet (Today/more is P52's). |
Do not read this as "screenshots match v4": G7 needs the differences above closed or accepted by the founder, then a fresh reviewer.
