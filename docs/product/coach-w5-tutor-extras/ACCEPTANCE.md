# Feature Contract: Coach Wave 5 / phase V7, Progress and tutor extras (lane L7)

AI-drafted under the founder's 5 Dec 2026 directive; **not separately approved**. Plan: `docs/product/coach-build/wave-5-tutor-extras.md` and `V4-ROADMAP-WITH-GATES.md` (V7, gate G7). Slug: `coach-w5-tutor-extras`. Owner: P44, lane L7 (`src/teachingpath`, `src/learning`, `src/reports`, `src/class-media`, `src/photos`, new `src/workshops`).

## Options and recommendation (reversible; PROVISIONAL, logged for the founder)
| Decision | Options | Taken |
|---|---|---|
| Promise guard location | (a) per screen; (b) one pure module used by stage approval, card approval and home ideas | (b) `src/teachingpath/promise.ts`; refusal text "reads as a promise" |
| Card approval and changing records | (a) approval stays; (b) approval tied to a fingerprint of the month's records, withdrawn when they change, recheck needed | (b) `src/reports/childCard.ts` |
| Home ideas | (a) AI-generated; (b) rule-based from ticked skills (data table), none when nothing ticked | (b) `src/teachingpath/skills.ts` |
| Workshop model | (a) new session model; (b) pure model first (capacity, fee, kit as separate lines, in-app cancel notices, refund only for coach review); database after a checkpoint | (b) `src/workshops/model.ts`; DB candidate in range 1600-1699 is the next step |
| Card approval moment | (a) separate Approve step then Send; (b) the coach's send is the approval, checked against the previewed records | (b) PROVISIONAL, keeps the existing preview-then-send flow and tests; an already sent card cannot be withdrawn yet (next: withdraw action using the `withdrawn` delivery state) |
| Talk step | (a) AI draft; (b) stages and signs built from the four answers in the coach's own words | (b) `templateDrafter` and `TALK_QUESTIONS` in `src/teachingpath/path.ts`, UI in `TeachingPathCard.tsx` (four prototype questions one at a time) |

## Criteria
| ID | Then | Test |
|---|---|---|
| TX-01 (S-05) | Four answers give a draft in the coach's words (Roman Hindi kept); fewer than four or a blank answer refused; parents see nothing before approval; an edit after approval is a new version | `testing/v4/unit/teachingpath/S-05-spoken-answers-draft-path.test.ts` and `e2e/teaching-path.spec.ts` |
| TX-02 (S-06) | A stage, sign or activity that reads as a promise (English, Hindi, Roman Hindi, any case) is refused at approval and stays Draft | `testing/v4/unit/teachingpath/S-06-promise-language-refused.test.ts`, `testing/v4/unit/progress/s06-promise-guard.test.ts`, `e2e/teaching-path.spec.ts` |
| TX-03 (S-27) | Thin month says little was recorded and implies nothing; empty month cannot be approved; card visible to the family only when approved; any change to attendance or notes withdraws approval until recheck, **on the server by trigger** (candidate 202612061200, P98) and in the app, where the withdraw call is awaited and a failure is shown ("The card could not be withdrawn. Check the connection and try again."); promise words refuse approval in the idea and in the card body (server); (c) PROVISIONAL (P28, 6 Dec): **a sent card is a dated snapshot; a later change produces a new card, and the old one is never silently edited** — the panel says so after sending | `s27-monthly-card.test.ts`; screen: `tests/component/MonthlyReportCard.card.interact.test.tsx` (send re-reads the records; changed records withdraw approval and re-preview; promise wording refused at send); server: `tests/child-cards-withdraw-trigger-db.test.ts`; client withdraw failure and snapshot line: `tests/component/ChildCardPanel.server.test.tsx` CS-06..CS-09 |
| TX-04 (S-28) | Home ideas only from ticked skills, none when none ticked, unticking removes, unknown skills ignored, tick history kept | `s28-skills-home-ideas.test.ts` |
| TX-05 (S-42) | Fee and kit are separate lines, kit optional, capacity enforced, cancel makes in-app content-free notices and refunds to review only; the linked family reads the notice in the Parent app ("Camp cancelled", date, next action "Message your coach in Parent Plus about any fee you already paid."); strangers, ended links and other academies read nothing (P98, 6 Dec) | `s42-camp-kit-fee.test.ts`, `tests/workshop-notices-parent-db.test.ts`, `tests/component/WorkshopNotices.test.tsx`, `e2e/workshop-notices-parent.spec.ts` |
| TX-06 (export guard) | CSV cells starting `= + - @` tab or CR are neutralised | `tests/reports-export.test.ts` (existing) |
Not yet built (next increments): screens for talk, card and workshop; database candidate for workshops and approved cards; portfolio clip length and signed-URL checks (existing `tests/class-media.test.ts` covers consent); screenshots against v4; fresh G7 review.

**PROVISIONAL decisions, 5 Dec 2026 (P54, not separately approved; the founder may reverse):**
- S-05 talk step: an optional one-box "Describe how you teach" route sits under the four questions. It is not in the v4 prototype; options were (a) remove it, since the browser spec now targets the per-question field, (b) keep it as an extra input for coaches who prefer one paragraph. Recommended and taken: (b), reversible. It feeds the same drafter, which still quotes the coach's own words.
- S-05 talk step: "Record answer" stays hidden until voice input exists (lane P38).
- The draft editor shows two lines on purpose: "Edit anything; nothing is official until you approve." (browser spec B1) and "Draft. Parents cannot see it. Edit anything that does not sound like you." (v4 text, spec B4). Both are asserted by the independent spec, so neither can be dropped without an oracle change.

