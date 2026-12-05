# S-17 Attendance: none pre-marked, unmarked list, stale roster, single save

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-17. Features: CP-E1 (7.1-F2, 7.2-F1). Level: D B. Phase: V4. Owner lane: P42. Tests written independently by the P45 test lane.

> Pack text: Attendance: nobody is pre-marked; saving with unmarked children lists their names; roster changes while marking cause a review prompt; saved class cannot be saved twice

## Given / When / Then
- **Given** a class of Fictional Clay Class on its class day with 12 enrolled children (database) or 3 children Aarav, Kiara, Ria (browser).
- **When** the coach opens attendance, marks only some children, saves; then the roster changes mid-marking; then saves everyone; then taps Save again.
- **Then** no child starts marked ("0/3 marked"); saving with Aarav and Kiara unmarked saves nothing and says "Not marked: Fictional Aarav, Fictional Kiara"; a roster change says "The roster changed while you were marking. Review it, then save again." and saves nothing; the full save stores one mark per child and moves revision 0 to 1; a second save of the class is refused and the revision stays 1; later changes need a correction with a reason of 3 to 300 characters, and the history keeps the original mark.

## Fixtures (fictional only)
- Database: academy "Fictional Studio", batch "Clay Saturday", 12 children "Fictional Child 01..12" enrolled from 2026-11-01, class 2026-11-12 10:00-11:00 UTC; 2 children added later; a rival academy and coach. Context string `<batch>|2026-11-12T10:00:00.000Z|2026-11-12T11:00:00.000Z|scheduled`.
- Browser: fixture backend with Fictional Aarav, Fictional Kiara, Fictional Ria in "Fictional Clay Class" (button "Attendance for Fictional Clay Class at 16:00"); a 4th child "Fictional Mira" is added behind the screen to simulate a roster change; a second device is simulated by setting revision 1 and all marks Present in the fixture.

## Expected screens (prototype v4)
`attendance` (children with a "Not marked" pill until tapped; button "Save attendance (done/total)"), `attview` ("Saved attendance", pills per mark, "History", "No corrections. Original marks show as saved."), `correct` ("Correct a mark", "Reason (required)", "A new version is added. History is never overwritten."). Prototype messages: "Not marked: <names>", "The roster changed while you were marking. Review it, then save again.", "Attendance is already saved.", "Not saved. You are offline. Your marks are kept as an unsent draft.", "A reason is required.", "Attendance saved." Product copy that already satisfies the behaviour: "Draft saved on this device", "Attendance saved to your class. Present: n ...", "Save correction with reason", "Correction saved: 1 mark changed". Empty roster: "No active students are enrolled for this class date." Error: role alert with a reference.

## Negative and boundary cases
- N1 save with 0 marks refused, nothing stored (db T8); 11 of 12 refused (db T2, unit U2).
- N2 all Excused is a valid full save (db T9, unit U2).
- N3 double tap sends one save (browser B6).
- N4 stale edit on a second device refused, other device's marks kept (db T10, browser B9).
- N5 offline keeps the draft: see S-19.
- N6 child leaves mid-marking: save including the leaver refused, 11 remaining accepted (db T7, unit U5).
- N7 two children added after open: the 12-mark save is refused, 14 accepted (db T6, unit U4, browser B4).
- N8 second save at revision 0 is refused (db T4); second save at revision 1 with different marks is refused (db T5); second save at revision 1 with the SAME marks is currently accepted (db T14, browser B7: DEFECT).
- N9 unknown status or repeated child refused (db T8).
- N10 another academy's coach cannot save or correct (db T11).
- N11 correction: blank or 2 characters refused, 3 accepted, no-change or unmarked child refused, history keeps the original and the reason (db T12, T13, unit U6, U7, browser B8).

## X1 to X10
- X3 Safe saving: partial or stale saves store nothing; one save per class; success text only after a confirmed save (db T2-T6, T14; browser B2, B4, B6, B7).
- X4 Two devices: a second device holding revision 0 is refused and cannot overwrite (db T10, browser B9).
- X9 History: every correction adds a version with its reason; the first mark stays (db T12, browser B8).
- X10 Connection: offline save is S-19; a lost response is reconciled read-only (builder tests).
- Not applicable: X1 (fixed choice of four marks, no free text except the correction reason, covered by U7), X2 (class lists are capped at 500 and tested by the builder), X5 (covered as N10), X6, X7, X8.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-17 T1-T13 | db | testing/v4/db/classday/S-17-attendance-save.test.ts | nobody pre-marked; 11 of 12 refused; full save; second save at old revision refused; different marks at new revision refused; roster grows; child leaves; 0 marks and unknown status; all excused; two devices; other academy; correction reason and history; no-change correction | PASS (13) |
| S-17 T14 | db | same | second save with the SAME marks at the current revision is refused | BLOCKED-BY P42 (database accepts it, revision becomes 2) |
| S-17 U1-U8 | unit | testing/v4/unit/classday/S-17-attendance-rules.test.ts | roster, complete marks, roster growth, leaver, changed marks, reason bounds, draft parsing | PASS (8) |
| S-17 B1 | browser | testing/v4/e2e/S-17-attendance-save.spec.ts | nobody pre-marked, 0/3 marked | PASS |
| S-17 B2 | browser | same | unmarked save stores nothing, marks stay | PASS |
| S-17 B3 | browser | same | "Not marked: Fictional Aarav, Fictional Kiara" | BLOCKED-BY P42 |
| S-17 B4 | browser | same | roster change refuses and keeps marks | PASS |
| S-17 B5 | browser | same | "The roster changed while you were marking. Review it, then save again." | BLOCKED-BY P42 |
| S-17 B6 | browser | same | double tap one save | PASS |
| S-17 B7 | browser | same | saved class cannot be saved twice | BLOCKED-BY P42 |
| S-17 B8 | browser | same | correction needs a reason, history shows both | PASS |
| S-17 B9 | browser | same | two devices, stale screen refused | PASS |
