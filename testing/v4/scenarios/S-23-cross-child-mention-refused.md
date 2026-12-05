# S-23 Cross-child mention refused

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-23; REQUIREMENTS CP-F5; `09-ai-privacy-safeguarding.md` (no text naming another child reaches a family). Features: CP-F5. Level: U D B. Phase: V2. Owner of open gaps: P38.

> Pack text: Voice about Ria mentions "unlike Aarav": approve is refused with "remove Aarav"; nicknames are not detected so the coach checks

## Given / When / Then
- **Given** the sample P-4 "Ria made a bowl, unlike Aarav who found it hard. Kiara smiled all class." on roster RA.
- **When** the coach assigns the first sentence to Ria (or edits any note to add another child's name) and taps send.
- **Then** approve is refused with "Remove Aarav from Ria’s note. Nicknames are not detected, so please check."; nothing is saved or queued; no text naming another child ever reaches a family, also when the app screen is bypassed (direct service or database call).

## Fixtures (fictional only)
- P-4 and roster RA; roster RH (Hindi name "आरव") from `testing/v4/eval/prototype-samples.json`; eval cases E-41 to E-46 (zero leak, reused from `testing/v4/eval/splitter.eval.test.ts`).
- Database: Clay Juniors with Ria, Aarav, Kiara, Vihaan (ids 71..74).

## Expected screens (prototype v4)
- View `speak`, step `drafts`; failure message exactly: "Remove Aarav from Ria’s note. Nicknames are not detected, so please check." Group note: "The group note names <names>. Remove names from group notes."
- Built app: the splitter already leaves the two-name sentence unassigned (T1, passes); the refusal on approve is missing for single-child notes (BLOCKED tests); group notes are already refused (T8).

## Negative and boundary cases
- N1 possessive "Aarav’s" is caught: T3, D3.
- N2 a Hindi mention of another child is caught: T6.
- N3 a name that appears only after an edit is re-checked on approve: T4.
- N4 a direct approve (service call, database call) is refused too: T5, D2, B1.

## X1 to X10
- X1 Input: whole-word, possessive and non-Latin names are checked on the final text, not on the draft (T3, T4, T6).
- X5 Access: another child's name never reaches a family through a single-child or a group note (T2, T8, D2, D4).
- X9 History: a refused approve leaves no observation, handoff or history row (D2, D4).
- Not applicable: X2, X3, X4, X6, X7, X8, X10 because the scenario adds a validation on the existing review screen, not a new list, save path or connection handling.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-23-T1 | unit | testing/v4/unit/voice/S-23-cross-child-mention.test.tsx | P-4: two-name sentence not copied to either child, Send disabled | PASS |
| S-23-T2 | unit | same | assign to Ria and send: refused "Remove Aarav from Ria’s note ...", nothing reaches a family | BLOCKED-BY P38 |
| S-23-T3 | unit | same | possessive "Aarav’s" added by an edit is refused (N1) | BLOCKED-BY P38 |
| S-23-T4 | unit | same | name typed in after an edit is re-checked on approve (N3) | BLOCKED-BY P38 |
| S-23-T5 | unit | same | service called directly refuses with "Remove Aarav" (N4) | BLOCKED-BY P38 |
| S-23-T6 | unit | same | Hindi mention of another child refused (N2) | BLOCKED-BY P38 |
| S-23-T7 | unit | same | a note naming only its own child is not refused | PASS |
| S-23-T8 | unit | same | group note naming a child is refused | PASS |
| S-23-D1 | db | testing/v4/db/voice/S-23-direct-approve.test.ts | own-name note is saved and queued (control) | PASS |
| S-23-D2 | db | same | direct save of "unlike Aarav" for Ria alone is refused (N4) | BLOCKED-BY P38 |
| S-23-D3 | db | same | possessive refused the same way (N1) | BLOCKED-BY P38 |
| S-23-D4 | db | same | group note naming a child is refused | BLOCKED-BY P38 |
| S-23-B1 | browser | testing/v4/e2e/S-23-cross-child-mention.spec.ts | assign to Ria, send: refused with "Remove Aarav from Ria’s note ...", nothing queued | BLOCKED-BY P38 |
