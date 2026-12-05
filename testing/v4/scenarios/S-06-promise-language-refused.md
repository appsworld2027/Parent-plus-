# S-06 Promise language refused on stage approval

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-06; `08-rules-states-data.md` rule 12; `09-ai-privacy-safeguarding.md` rule 2 ("no 'will be fluent by', no ranking, no comparison between children"). Features: CP-F11. Level: U (plus database). Phase: V7. Owner of open gaps: P44. The built teaching path has NO promise guard at all (`src/teachingpath/path.ts` approvePath, `publish_teaching_path`).

> Pack text: Given a stage that says "will master by age 6", when approving, then it is refused: "reads as a promise"

## Given / When / Then
- **Given** a Draft stage named "will master by age 6".
- **When** the coach taps "This sounds like me: approve" (or a client calls the publish function directly).
- **Then** approval is refused with "This reads as a promise about a child. Say what the class works on instead."; no version is created, parents see nothing new, and the stage stays Draft.

## Fixtures (fictional only)
- Promise texts: "will master by age 6", "WILL MASTER BY AGE 6", "will be fluent by June", "We guarantee confidence", "Your child will learn to read", "will be able to swim by age 6", "best in class", "better than the other children", "छह साल की उम्र तक माहिर हो जाएगा".
- Neutral controls: "Rolls a coil", "Ages 4 to 7, often months 3–6", "Pot made by the child", "Tells a message".
- Stage: name "Making friends with clay", when "First 1–3 months of regular classes", acts ["Pinch pots"], signs ["Rolls a coil"].

## Expected screens (prototype v4)
- View `path` with Draft note and the approve button; failure toast text exactly "This reads as a promise about a child. Say what the class works on instead."; on success "Approved. You can now tap topics after class." (the prototype tests only stage name and "when"; this spec extends the guard to acts and signs because rule 12 says "no promises about children").
- Not applicable: loading, offline (refusal is local).

## Negative and boundary cases
- N1 mixed case "WILL MASTER": T5.
- N2 other promise wording ("will be fluent by", "guarantee", "will learn to", "will be able to"): T4.
- N3 promise inside a sign or activity line: T6.
- N4 ranking and comparison ("best in class", "better than the other children"): T7.
- N5 Hindi equivalent: T8 (wording is a proposal; the builder may widen the list, not narrow it).
- N6 neutral wording approves (control): T1, and words containing "by", "age" innocently are not refused: T9.
- N7 the guard cannot be bypassed by a direct call: D1, D2.

## X1 to X10
- X1 Input: case variants, Indian script, wording inside every field (N1 to N5).
- X5 Access: a direct database call is not a way around the guard (D1, D2).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 because the guard is a pure text rule on one action; version history is covered by S-05.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-06-T1 | unit | testing/v4/unit/teachingpath/S-06-promise-language-refused.test.ts | neutral stage approves (control) | PASS |
| S-06-T2 | unit | same | "will master by age 6" refused, nothing approved | BLOCKED-BY P44 |
| S-06-T3 | unit | same | exact prototype wording | BLOCKED-BY P44 |
| S-06-T4 | unit | same | other promise wording refused | BLOCKED-BY P44 |
| S-06-T5 | unit | same | upper case refused | BLOCKED-BY P44 |
| S-06-T6 | unit | same | promise in a sign or activity refused | BLOCKED-BY P44 |
| S-06-T7 | unit | same | ranking and comparison refused | BLOCKED-BY P44 |
| S-06-T8 | unit | same | Hindi promise refused | BLOCKED-BY P44 |
| S-06-T9 | unit | same | innocent "by"/"age" wording not refused | PASS |
| S-06-D1 | db | testing/v4/db/teaching-path/S-05-S-06-teaching-path.test.ts | direct publish of a promise refused (22023) | BLOCKED-BY P44 |
| S-06-D2 | db | same | promise in a sign refused by the database | BLOCKED-BY P44 |
