# V2 Speak screenshots (P57, 5 Dec 2026)

Command: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test -c testing/v4/runs/2026-12-05-V2/capture.config.ts --trace off` (7 tests, all captured). Fictional fixtures and a stubbed transcriber only; no hosted project, no provider. v4 shots drive a throw-away copy of the approved prototype (source file untouched).

| State | App (`screens/app-*`) | v4 (`screens/v4-*`) | Parity |
|---|---|---|---|
| Speak start | app-speak-start | v4-speak-start | NOT MATCHED (layout) |
| Review, shared first name or no name: Needs assigning | app-speak-review-needs-assigning | v4-speak-review-needs-assigning, v4-speak-review-unknown-name | Words match (count, reason, per-child note); layout NOT MATCHED |
| Review, another child named | app-speak-review-refusal | v4-speak-review-comparison | Refusal wording matches; layout NOT MATCHED |
| Nothing to send | app-speak-nothing-to-send | none (v4 shows the message on approve) | Words match |
| Failed transcription | app-speak-fail | v4-speak-fail | Words match; layout NOT MATCHED |
| Offline wait | app-speak-wait-offline | none captured | Words match the prototype text |
| Happy review, 180 s cap, discarded | not captured (no app fixture for them) | v4-speak-review-happy, v4-speak-cap-180, v4-speak-discarded | NOT RUN in the app |

**Verdict: "screenshots match v4 for every state of Speak" (G2) is NOT met.** The copy and the rules match v4; the layout does not. Differences seen: v4 has a dedicated "Speak feedback" screen with the batch name and child count, a "Needs assigning (n)" card with a Send-to select and Assign button, "Notes by child" cards with a delivery pill ("In their Parent Plus inbox") and a separate "Group note / No child names" card. The app embeds Speak inside the Post screen (below the observation form), shows plain note cards with "Skip this note", and has no delivery pill or assign select (it uses one chip per child). Closing the gap is a UI task (a dedicated Speak screen in src/observations or src/voice), not done here.
