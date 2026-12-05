# V2 Speak screenshots (P57, 5 Dec 2026)

Command: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test -c testing/v4/runs/2026-12-05-V2/capture.config.ts --trace off` (7 tests, all captured). Fictional fixtures and a stubbed transcriber only; no hosted project, no provider. v4 shots drive a throw-away copy of the approved prototype (source file untouched).

## Re-run after the dedicated Speak screen (P60, G2d, 5 Dec 2026)

Same command and fictional fixtures; 10 captures (all pass). A family link is stubbed for the first child only so one pill reads "In their Parent Plus inbox" and the rest "Held until they connect". The Today V1 deck is not touched.

| State | App (`screens/app-*`) | v4 (`screens/v4-*`) | Parity |
|---|---|---|---|
| Speak start | app-speak-start | v4-speak-start | Matches: header with batch and child count, "Just talk. We split it by child.", privacy line, Start recording, Type instead. App adds the upload-a-file control (browser fallback) |
| Offline wait | app-speak-wait-offline | none captured | Words match the prototype |
| Review, needs assigning, unknown name | app-speak-review-needs-assigning | v4-speak-review-needs-assigning, v4-speak-review-unknown-name | Matches: "Needs assigning (n)", reason, Send to select (Group note / names / Discard) + Assign, Notes by child, Group note, buttons, footer. App also keeps name chips and a Skip control (kept so the independent oracle names still work) |
| Review, happy | app-speak-review-happy | v4-speak-review-happy | Matches: Notes by child with delivery pill and Skip beside the name, "Note for X's family", Group note card "No child names", Approve and send in app, Discard all |
| Review, another child named | app-speak-review-refusal | v4-speak-review-comparison | Refusal wording matches |
| 180 s cap | app-speak-cap-180 | v4-speak-cap-180 | Cap note shows |
| Done | app-speak-done | none captured (v4 done is in the prototype code) | One update per child with its pill, held note, "Nothing went to WhatsApp" |
| Failed transcription | app-speak-fail | v4-speak-fail | Words match |
| Discarded | app-speak-discarded | v4-speak-discarded | Words match |
| Nothing to send | app-speak-nothing-to-send | none | Words match |

Known layout differences kept on purpose (PROVISIONAL, for P28 and the fourth reviewer): (1) "Not mentioned today" lists names as plain tags, not "+ name" add buttons (adding a child note with no saved draft item would send an id the database never saw); (2) the Group note card appears even with no group note and says "No group note in this recording." (v4 always shows an editable box); (3) the v4 CP-F pills at the top of the header are prototype requirement ids, not shown; (4) the "Review your voice note" line is kept above the promise because an independent oracle (S-24 R2) asserts it; (5) the delivery pill is hidden when the family list could not be read (nothing guessed).

NOT RUN: seeded expired-audio sweep, cron firing, live provider (DEBT-17), hosted signed-in DB-guard call.
