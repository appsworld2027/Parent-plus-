# V7 screens vs v4 prototype (author evidence, 5 Dec 2026, P54; NOT an independent review)
Prototype captures: `v4-*.png` from `coach-plus-prototype-v4.html` (412x915, fictional data). App captures: `app-*.png` from `e2e/v7-screens.spec.ts` (local Chromium, test backend).

| View | v4 | App | Result |
|---|---|---|---|
| talk | `v4-talk.png` | `app-talk.png` | CLOSER, still PARTIAL. Now matches: title "Tell us how you teach", "Question n of 4", hint, four questions, Next question, Skip, "I would rather start from a sample" (v4 sample list with the not-reviewed note, e2e S-05 v4). Remaining differences: the app shows the step inside the batch page, not its own screen; "Draft my path" and "Back" show at every question; "Record answer" is hidden until voice exists (lane P38, PROVISIONAL, 5 Dec 2026). |
| paths | `v4-paths.png` | `app-paths.png` | CAPTURED, side by side comparison not written up. |
| card | `v4-card.png` | `app-card.png` | DIFFERENT (not a match). v4: its own screen "Ria · November" with a cream card in three sections (Attendance, What the class worked on while Ria was there, What the coach saw), the line "This card compares no child with another.", "One idea for home (optional)" with "Use a suggested idea", and an explicit "Approve card" button. App: a text-block report inside the student profile ("Child card: monthly progress report", month buttons, free text, preview text, send in app); approval is the send itself (#216 design), no sections, no home idea. A rebuild to the v4 card is the next increment. |
| camp | `v4-camp.png` | NOT RUN | BLOCKED: `WorkshopsSection`, `SkillsChecklist` and `PortfolioCard` are still not mounted on any screen on MM/development (lane L1 shell, P70). |
Do not read this as "screenshots match v4": G7 needs the differences above closed or accepted by the founder, then a fresh reviewer.
