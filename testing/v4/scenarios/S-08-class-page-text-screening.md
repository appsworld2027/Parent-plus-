# S-08 Page text refuses flat number, phone and child names

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-08; `07-prd.md` R-K3 ("names of roster children are blocked" on the class page); prototype `A.savepage`. Features: CP-B4. Level: U (plus database). Phase: V6. Owner of open gaps: P41.

> Pack text: Given a page text with a flat number or 10-digit phone, when saving, then it is refused; child names are refused

## Given / When / Then
- **Given** the Class Page editor of a coach whose roster has Ria Shah, Aarav, रिया.
- **When** they save text containing "Flat 4B Rose Apts", "98765 43210" or "Ria is our best", or clean text "Pinch pots, ages 4 to 7".
- **Then** a flat number or phone is refused with "Do not put an address, phone number or email on this page. Web links are not allowed either. Write ages and times in words, for example "ages 3 to 5"."; a child name is refused with "Do not name children on this page."; clean text saves. The database applies the contact rule too.

## Fixtures (fictional only)
- Children: "Ria Shah", "Aarav", "रिया"; database roster "Ria", "Aarav Menon" (academy A) and "Zoya" (academy B).
- Texts: "Flat 4B Rose Apts", "house no 12", "Plot 7", "9876543210", "98765 43210", "98765-43210", "+91 98765 43210", "(098) 7654 3210", "98.76.54.32.10", "९८७६५४३२१०", "98765 432101" (11 digits), "98765 4321" (9 digits), "Ria is our best.", "We love Maria and Ariana clay days.", "<b>Bold clay classes</b> for ages 4 to 7, slow and kind.", Hindi sentence about teaching.

## Expected screens (prototype v4)
- `classpage` field "About your classes" and button "Save wording". Prototype messages: "Write a line about your classes." (empty), "Remove child names: <names>", "Remove the flat number or phone number from the page.", success "Saved." The built wording differs (single contact message, "Do not name children on this page."); accepted as equivalent, the reason is what the scenario needs.
- Field hints in the built editor: about 20 to 600 characters; area "Area or city only, not a street address".

## Negative and boundary cases
- N1 flat, house, plot, door numbers refused: T2.
- N2 phone with spaces, dashes, +91, brackets, dots, Devanagari digits: T3.
- N3 digit boundary: 9 digits in groups allowed, 10 and 11 refused: T4.
- N4 child name by first name, full name, Devanagari; whole word only (Maria is not Ria): T5.
- N5 same screening on activity, age group, price note; area has its own reason: T6, T7.
- N6 length: empty and 19 refused, 20 and 600 ok, 601 refused (limit 600 per the field hint; the earlier draft said 1000, unsourced): T8.
- N7 Hindi text accepted; "<b>" kept as literal text and never rendered as HTML: T9.
- N8 web links, emails refused: T10.
- N9 direct API call: contact text refused by the database (D1); a roster child name is NOT refused by the database today: D3 (BLOCKED, rule R-K3 says "everywhere text can reach another family").

## X1 to X10
- X1 Input: required empty, min/max/one beyond, spacing variants, Indian scripts, markup-like text (T2 to T10).
- X5 Access: direct API call is subject to the same rules (D1, D3).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 because this scenario is a pure text validation; sharing and approval are S-07.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-08-T1 | unit | testing/v4/unit/classpage/S-08-class-page-text-screening.test.ts | clean text saves | PASS |
| S-08-T2 | unit | same | flat number refused | PASS |
| S-08-T3 | unit | same | 10-digit phone spellings refused | PASS |
| S-08-T4 | unit | same | 9/10/11 digit boundary | PASS |
| S-08-T5 | unit | same | child names refused, whole word | PASS |
| S-08-T6 | unit | same | same screening on other fields | PASS |
| S-08-T7 | unit | same | area field own reason | PASS |
| S-08-T8 | unit | same | length boundaries | PASS |
| S-08-T9 | unit | same | Hindi ok, markup literal | PASS |
| S-08-T10 | unit | same | links and emails refused | PASS |
| S-08-D1 | db | testing/v4/db/coach-page/S-07-S-08-class-page.test.ts | flat and phone refused by the database | PASS |
| S-08-D2 | db | same | clean text saves | PASS |
| S-08-D3 | db | same | direct call naming a roster child refused | BLOCKED-BY P41 |
