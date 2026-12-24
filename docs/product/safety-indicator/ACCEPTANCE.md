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

> **Notice (K5, founder decision 1 Dec 2026):** the parent-agreement tick on the safety card is dropped (DEBT-12). Wherever this file or SCENARIOS.csv mentions the agreement being required (SC-02 original, SI-C6 original), that wording is superseded; the new behaviour is in SC-K5, SC-02/SC-02b/SC-02c/SC-02d and SI-C6 (K5). Needs candidate 202612010062 on the database.

## Acceptance criteria
| ID | Given | When | Then |
|---|---|---|---|
| SI-01 | owner opens Students or a batch | list shows | children with a note show "Safety note"; others none |
| SI-02 | assistant with active grant | asks for flags | only children currently enrolled in an assigned batch; ids only |
| SI-03 | any caller | flags returned | no note text |
| SI-04 | parent, other academy coach, signed out, revoked or other-academy assistant | asks for flags | refused |
| SI-C3 | load fails | list shows | one alert, no badges |
| SC-01..04 | owner | saves card | contact required; limits 200/300; others refused. SUPERSEDED in part (K5, 1 Dec 2026): the parent-agreement requirement is dropped. |
| SC-K5 | owner | saves a card with no tick | saved; blank contact still refused; cards saved earlier stay valid; candidate 202612010062 (not applied) |
| SC-06 | owner has the card open on two phones | saves on the second after the first changed it (P280, S1, 23 Dec 2026) | nothing is written; a line this phone did not change takes the card's words; for a line it did change both versions are shown and the owner chooses, then saves over the card just shown. "Card saved." shows only while both lines are the saved card. Same in the earlier form and in V6. Another change meanwhile asks again; if the card cannot be read, nothing is saved and the text stays. Candidate 202612232180 (not applied): until then the app reads the card again right before saving |

## Tests
SC-06: `tests/v6-safety-card-checked-candidate.test.ts`, `tests/safety-card-save.test.ts`, `tests/component/SafetyCardChanged.test.tsx`, `testing/v6/more-student.spec.ts`.
`tests/safety-flags-database.test.ts` (disposable PGlite), `tests/safety-flags.test.ts`, `tests/component/SafetyIndicator.test.tsx`. Hosted check NOT RUN. Assistant screen wiring NOT DONE (`src/staff` is outside this track).
