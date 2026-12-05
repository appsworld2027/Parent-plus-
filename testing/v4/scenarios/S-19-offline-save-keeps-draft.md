# S-19 Offline save keeps unsent draft

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-19. Features: CP-E1, CP-M7 (offline never claims success). Level: B. Phase: V4 (gate G4: offline behaviour test). Owner lane: P42. Tests written independently by the P45 test lane.

> Pack text: Offline at save: not saved, marks kept as unsent draft, no success message; reconnect asks to review

## Given / When / Then
- **Given** a coach who has marked Fictional Aarav, Kiara and Ria Present on a class and then loses the connection (Playwright `context.setOffline(true)`; `navigator.onLine` is false).
- **When** they tap "Save attendance to class".
- **Then** nothing is saved on the server (revision 0, no marks, no save request received); the screen says "Not saved. You are offline. Your marks are kept as an unsent draft."; no success text ever appears; the three Present marks stay on screen; after a refresh the marks come back as "Unsent attendance draft restored from this device. Review and save to your class."; going back online never sends the draft by itself; only the coach's next tap on Save saves it, once; if another device saved meanwhile, the stale draft is not applied and the coach is asked to review.

## Fixtures (fictional only)
Fixture backend (no real service), 3 children, class "Fictional Clay Class" 16:00-17:00 IST today; offline is applied after the marks and "Draft saved on this device" appear; a second device is simulated by writing revision 1 and all Absent marks into the fixture and its session storage.

## Expected screens (prototype v4)
`attendance` with the offline switch on. Prototype message when saving offline: "Not saved. You are offline. Your marks are kept as an unsent draft." Other offline copy: "You are offline. Nothing was changed or sent." (writes), "This request could not finish. Nothing was changed." (a correction), banner in the product "You are offline. Saved data may be out of date. Changes are refused or kept as drafts." States covered: offline banner, unsent draft, restored draft, stale-draft review dialog "The saved class or attendance changed".

## Negative and boundary cases
- N1 success text never appears while offline (B1).
- N2 draft survives refresh (B4).
- N3 reconnect never sends silently: 3 seconds back online, still zero save requests (B5).
- N4 second device edited meanwhile: stale warning, server marks stay (B7).
- N5 deliberate save after reconnect saves once and only then shows success (B6).
- N6 offline correction changes nothing and shows no success (B8).
- N7 the offline alert can take several seconds to appear in the product (the test allows 20 s): a timing note for the builder, not a failure.

## X1 to X10
- X4 Two devices: a draft made before another device saved is compared with the server on reopening and is not applied (B7).
- X6 Navigation: the draft is found again after a refresh and from Schedule (B4).
- X10 Connection: offline banner, no false success, no silent resend, exact message (B0-B8).
- Not applicable: X1 (no new input), X2, X3 (single save, covered in S-17), X5, X7, X8, X9 because this scenario only concerns losing the connection at the save moment.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-19 B0 | browser | testing/v4/e2e/S-19-offline-save-keeps-draft.spec.ts | offline banner text | PASS |
| S-19 B1 | browser | same | offline Save: server untouched, no success message | PASS |
| S-19 B2 | browser | same | marks kept on screen as unsent draft | PASS |
| S-19 B3 | browser | same | exact message "Not saved. You are offline. Your marks are kept as an unsent draft." | BLOCKED-BY P42 |
| S-19 B4 | browser | same | draft survives refresh and is restored for review | PASS |
| S-19 B5 | browser | same | reconnect never sends by itself | PASS |
| S-19 B6 | browser | same | deliberate save after reconnect saves once | PASS |
| S-19 B7 | browser | same | second device edited meanwhile: review dialog, server marks kept | PASS |
| S-19 B8 | browser | same | offline correction changes nothing | PASS |
