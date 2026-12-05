# S-22 Nickname or unknown name unassigned

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-22; REQUIREMENTS CP-F3. Features: CP-F3. Level: U. Phase: V2. Owner of open gaps: P38.

> Pack text: Nickname or unknown name: not guessed; text goes to unassigned; coach assigns

## Given / When / Then
- **Given** the roster RA (Ria, Aarav, Kiara, Vihaan) has no "Chhotu", and the spoken sample P-3: "Ria rolled a long coil. Chhotu was very patient with the glaze. She also helped tidy up."
- **When** the coach opens the drafts.
- **Then** only Ria has a note ("Ria rolled a long coil."); the Chhotu sentence and "She also helped tidy up." are not attached to anyone (not to Ria either) and wait unassigned; Send is disabled; the coach assigns them to a chosen child (assignment saved first) or skips them.

## Fixtures (fictional only)
- P-3 and roster RA (`testing/v4/eval/prototype-samples.json`); extra transcripts "Ria rolled a coil. She also helped tidy up.", "Kiki was very patient with the glaze.", "Ari did well today."
- The splitter itself (E-13 to E-17, nickname and unknown names) is covered by `testing/v4/eval/splitter.eval.test.ts` and reused.

## Expected screens (prototype v4)
- View `speak`, step `drafts`: "Needs assigning (2)" with one card per sentence, reason "No name on this roster. Not guessed." (the pronoun sentence: "General remark after a child. Is it for the group?"), "Send to" select, "Assign".
- Built app: one "Which child is this for?" card per unassigned item and "Assign note N to <name>" buttons. The built splitter joins both unknown sentences into a single card (BLOCKED test T6).

## Negative and boundary cases
- N1 "She also helped tidy up" never attaches to Ria: T2.
- N2 "Kiki" is not Kiara: T3.
- N3 "Ari" is not Aarav: T4.

## X1 to X10
- X1 Input: unknown, short and look-alike names are never matched by guess (T1 to T4).
- X5 Access: the coach's chosen assignment is the only way text reaches a child; Ria's note never gains the unknown text (T2, T5).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 because this scenario only changes what the split result looks like; saving, history and connection rules are tested in S-20, S-21 and S-24.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-22-T1 | unit | testing/v4/unit/voice/S-22-unknown-name.test.tsx | P-3: only Ria has a note, unknown text waits, Send disabled | PASS |
| S-22-T2 | unit | same | "She also helped tidy up" not attached to Ria (N1) | PASS |
| S-22-T3 | unit | same | "Kiki" is not Kiara (N2) | PASS |
| S-22-T4 | unit | same | "Ari" is not Aarav (N3) | PASS |
| S-22-T5 | unit | same | coach assigns the Chhotu text to Kiara, saved first, Ria unaffected | PASS |
| S-22-T6 | unit | same | one card per unknown sentence, "Needs assigning (2)", "No name on this roster. Not guessed." | BLOCKED-BY P38 |
