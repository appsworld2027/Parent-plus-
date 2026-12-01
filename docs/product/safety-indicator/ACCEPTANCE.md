# Feature Contract: Safety indicator on lists and structured safety card (audit P-01, step 5)

Status: AI-DRAFTED, not separately approved. Built under the founder's continuous-build direction. Never overrides the Coach Plus prototype (`V.safety`, `V.scard`).

## Why
A coach could see a child's safety note only by opening that child. The prototype shows a flag on lists and a structured card (emergency contact, pick-up, parent agreement).

## Decisions (recommended option taken; reversible)
| Decision | Options | Taken |
|---|---|---|
| What an assistant sees | (a) indicator only; (b) full note; (c) nothing (today) | (a): an assistant sees THAT a child in their assigned batches has a note, never the text. Existing table rules are unchanged (owner-only read). |
| Failed load | show nothing; show warning | Warning, once per list; never reads as "nobody has a note". |
| Card "missing" amber flag from the prototype | build now; later | Later (not built). |

## Acceptance criteria
| ID | Given | When | Then |
|---|---|---|---|
| SI-01 | owner opens Students or a batch | list shows | children with a note show "Safety note"; others none |
| SI-02 | assistant with active grant | asks for flags | only children currently enrolled in an assigned batch; ids only |
| SI-03 | any caller | flags returned | no note text |
| SI-04 | parent, other academy coach, signed out, revoked or other-academy assistant | asks for flags | refused |
| SI-C3 | load fails | list shows | one alert, no badges |
| SC-01..04 | owner | saves card | contact and parent agreement required; limits 200/300; others refused |

## Tests
`tests/safety-flags-database.test.ts` (disposable PGlite), `tests/safety-flags.test.ts`, `tests/component/SafetyIndicator.test.tsx`. Hosted check NOT RUN. Assistant screen wiring NOT DONE (`src/staff` is outside this track).
