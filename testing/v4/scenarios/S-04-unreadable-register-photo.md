# S-04 Unreadable register photo, no guessing

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-04; REQUIREMENTS 3.2-F3 ("Coach reviews every row before saving; nothing is auto-merged"). Features: CP-C3. Level: B (unit and browser here). Phase: V6. Owner of open gaps: P41.

> Pack text: Given an unreadable register photo, then no field is guessed and the coach can type names; blank age stays blank

## Given / When / Then
- **Given** a coach on Import from register photo with the vision provider faked.
- **When** (a) the photo is unreadable (no students, no lines), then (b) a readable photo has the row "Yuvan" with a blank age.
- **Then** (a) no rows are created, nothing is saved, and the coach is told to retake the photo or type names; (b) the Age box stays empty (not 0) and the saved payload has `age: null`; rows are saved only after the coach checks them.

## Fixtures (fictional only)
- Scan replies: `{students:[],warnings:[],rawLines:[]}` (unreadable); `{students:[{name:"Yuvan",age:null}],rawLines:["Yuvan"]}`.
- Roster: existing child "Ria" age 5. Bytes: JPEG header, PNG header, WebP header, `%PDF`, `GIF8`, plain text.

## Expected screens (prototype v4)
- View `import`: "Import from register photo", "Nothing is saved until you check every row.", buttons "Use sample register photo", "Sample: unreadable photo", link "Type names instead".
- Action `badscan` message: "The photo could not be read. No fields were guessed. Retake it or type the names."
- View `scan` rows: heading "Check every row", "A blank field stays blank. Matching names need your choice.", button "Save checked rows".
- Built app: error "No readable students found. Try a clearer photo." (gap against prototype, T10/T14); offline and provider failure messages already exist.

## Negative and boundary cases
- N1 unreadable photo gives zero rows and zero guessed names: T1, T12.
- N2 headings, phone numbers and "Age" lines are not turned into names: T2.
- N3 blank, missing, spaces, fractional or word age stays blank: T3, T13.
- N4 blank age is `null` in the import payload: T4.
- N5 nothing selected is refused; unselected rows never reach the payload (rows saved only after review): T5.
- N6 a name matching an existing child needs an explicit choice, never auto-merged: T6.
- N7 file size: 5 MB accepted, 5 MB plus 1 byte and an empty file refused (the product limit; no source states 20 MB, the earlier draft of this spec had no source): T7.
- N8 non-image refused (PDF, GIF, text), type checked by content: T8.
- N9 more than 50 rows refused, 50 accepted: T9.
- N10 provider timeout shows a retry: covered by the existing `e2e/roster-scan.spec.ts` (NOT re-run in this lane).

## X1 to X10
- X1 Input: file size and type boundaries, blank fields, Indian script names (N3, N7, N8).
- X2 Screen states: unreadable result and review state (T12, T13).
- X3 Safe saving: nothing is written before review confirmation; a lost import response is retried safely (existing `e2e/roster-scan.spec.ts`).
- X10 Connection: provider unavailable shows a retry and keeps manual entry (existing spec; not re-run here).
- Not applicable: X4, X5, X6, X7, X8, X9 for this scenario because the unreadable-photo path creates no record and the review screen is covered by the existing roster tests.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-04-T1 | unit | testing/v4/unit/onboarding/S-04-unreadable-register-photo.test.ts | unreadable photo gives zero rows | PASS |
| S-04-T2 | unit | same | headings and numbers are not names | PASS |
| S-04-T3 | unit | same | blank age stays blank | PASS |
| S-04-T4 | unit | same | payload age is null | PASS |
| S-04-T5 | unit | same | nothing saved until checked | PASS |
| S-04-T6 | unit | same | matching name needs a choice | PASS |
| S-04-T7 | unit | same | 5 MB boundary | PASS |
| S-04-T8 | unit | same | non-image refused | PASS |
| S-04-T9 | unit | same | 50 row limit | PASS |
| S-04-T10 | unit | same | prototype unreadable message in the screen | BLOCKED-BY P41 |
| S-04-T11 | unit | same | "Type names instead" offered | BLOCKED-BY P41 |
| S-04-T12 | browser | testing/v4/e2e/S-04-unreadable-register-photo.spec.ts | unreadable photo shows error, saves nothing | PASS |
| S-04-T13 | browser | same | blank age box stays empty | PASS |
| S-04-T14 | browser | same | prototype message on screen | BLOCKED-BY P41 |
