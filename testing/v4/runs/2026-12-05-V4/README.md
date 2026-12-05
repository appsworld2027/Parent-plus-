# V4 class day (lane L4, gate G4): author evidence, 5 Dec 2026

Author evidence only. The independent G4 reviewer is NOT requested yet (see "Still red").

## Executed in this session (branch ai/v4-classday2-20261205, base 3944edb)
| What | Command | Result |
|---|---|---|
| Browser: attendance, one-minute class, offline (strict, no blocked placeholders) | `V4_STRICT=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test testing/v4/e2e/S-17-attendance-save.spec.ts testing/v4/e2e/S-18-one-minute-class.spec.ts testing/v4/e2e/S-19-offline-save-keeps-draft.spec.ts testing/v4/e2e/classday` | PASS (S-17 9, S-18 8, S-19 9, S-35/S-39 batch screens 5; the six formerly BLOCKED-BY P42 browser tests now run as plain tests) |
| Browser: schedule-change journeys (unwell, cancel, reschedule, holiday, failed notice retry) | `npx playwright test e2e/schedule-changes.spec.ts e2e/week-fees-unwell.spec.ts testing/v4/e2e/S-33-*.spec.ts testing/v4/e2e/S-34-*.spec.ts e2e/class-lifecycle.spec.ts e2e/classes.spec.ts e2e/attendance-correction.spec.ts e2e/attendance-patterns.spec.ts` | PASS (70 with the lines above; families are told in the app only, no wa.me) |
| Component: make-up propose screen, announcement send screen | `npx vitest run -c vitest.component.config.mts testing/v4/unit/classday` | PASS (23) |
| Make-up screen (S-35): empty, 7 of 8, full 8 of 8 disabled, accepted counts toward booked, class size check, failed propose, load failure, offline | in `testing/v4/unit/classday/S-35-makeup-propose-screen.test.tsx` | PASS (7) |
| Announcement screen (S-39): count, unconnected child, refused empty and child name, send once with a key, failed send keeps text and key, retry failed only, no children, audience failure, offline | `testing/v4/unit/classday/S-39-announce-screen.test.tsx` | PASS (6) |

Product changes behind the six formerly blocked browser tests: "Not marked: <names>" (S-17 B3), roster re-read before save with "The roster changed while you were marking. Review it, then save again." (S-17 B5), a saved class never sends a second save (S-17 B7), "What did the class do?" / "Tap what applies." / topic chips never counted as a child's achievement (S-18 B7, B8), "Not saved. You are offline. Your marks are kept as an unsent draft." (S-19 B3); error text now shows once on the class screen.

## Still red under `V4_STRICT=1` (independent tests; seams do not match the migrations yet), 29 tests
- DB: S-17 T14 (same-marks second save refused in the database); S-33 D4 to D6 (whole-day cancel function, saved-attendance cancel refusal, stored notice state); S-34 D5 (notice "not yet sent" state); S-35 T8 to T10 (test expects parent-callable `propose_makeup` and class `capacity`/expiry state; migration 202612051310 names are `request_makeup`, `propose_makeup_slot`, `accept_makeup`); S-38 T9 (coach-made report opens a private case); S-39 T6 to T8 (test expects `preview_batch_announcement`, `announcement_deliveries`; migration 202612051320 provides `announcement_audience` and per-child deliveries).
- Unit: S-16 T7 to T9 (private lesson clash, 20 minute travel warning, clash message text); S-33 U3 to U6 (health word never in notice, neutral reason, "No classes left to cancel today."); S-36 T2 to T5; S-37 T14, T15; S-39 U3 to U5.
- NOT RUN: S-15 browser leg, S-16 browser leg, S-37 browser leg, S-38 browser leg, My Week and one-minute card wiring in src/today (no L1 session owns it), screenshots against coach-plus-prototype-v4.html.
