# Feature contract: Coach Plus V4+ — wave W0 foundations (P0)

Status: AI-drafted 13 Dec 2026 under the founder's V4+ build direction; recommended options taken; **not separately approved**. Slug `coach-v4plus`. Full requirement list: [03-MODULE-SPECS.md](03-MODULE-SPECS.md). This contract covers the W0 engines only; later waves append their sections here.

## Why
Every V4+ screen depends on knowing what the coach teaches and what their schedule looks like. W0 builds that understanding as tested, pure engines before any screen changes. Nothing is visible to coaches in W0.

## In / Out
In: pack schema, guards, drawing/phonetics/gymnastics/general packs, expertise classifier, persona derivation, weekly pattern, schedule observations, coaching glance, next session, persona table candidate. Out: UI, theme, plans, page, assets, FAQ (later waves).

## Acceptance criteria (W0)
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W0-01 | each launch pack | loaded | schema valid, guards return no errors, minimum content met | expertise-packs.test.ts |
| V4P-W0-02 | a pack text containing "high demand" or "marketing" or a phone number | guards run | an error names the field | expertise-packs.test.ts |
| V4P-W0-03 | a physical-pack activity without supervision, age band or equipment | guards run | rejected | expertise-packs.test.ts |
| V4P-W0-04 | batch names such as "Sketching juniors", "Jolly Phonics A", "Tumble tots gym" | classified | drawing / phonetics / gymnastics; specialisation captured where named | expertise-classifier.test.ts |
| V4P-W0-05 | "Saturday batch" or empty text | classified | general | expertise-classifier.test.ts |
| V4P-W0-06 | two drawing batches and one phonetics batch | persona derived | expertise [drawing, phonetics], primary drawing | persona.test.ts |
| V4P-W0-07 | profile with no name and one batch | persona derived | complete persona, display name empty-safe, avatar neutral, theme from pack | persona.test.ts |
| V4P-W0-08 | Ananya fixture (3 batches, Mon/Wed/Fri, 4/5/6 PM, 60 min) | glance computed | 3 batches, 9 weekly sessions, 9 weekly hours, 39 average monthly sessions, 468 annual hours | glance.test.ts |
| V4P-W0-09 | Ananya fixture | observations computed | one back-to-back observation per teaching day pattern (summarised once), monthly variation explained, rhythm 2/2/3 days, preparation-reuse observation | schedule-insights.test.ts |
| V4P-W0-10 | two sessions overlapping | observations computed | a conflict observation names both batches | schedule-insights.test.ts |
| V4P-W0-11 | a session on an academy holiday | observations computed | holiday conflict with the date and holiday name | schedule-insights.test.ts |
| V4P-W0-12 | cancelled sessions this month | observations computed | cancellation impact counts them and the remaining sessions | schedule-insights.test.ts |
| V4P-W0-13 | no sessions | engines run | empty observations, zero glance, no crash | schedule-insights.test.ts, glance.test.ts |
| V4P-W0-14 | sessions in the past, a cancelled one and a future one | next session | the earliest future non-cancelled session | next-session.test.ts |
| V4P-W0-15 | persona table candidate | another user or anon reads or writes | denied; owner can read and update own row | coach-persona-db.test.ts |

## Decisions
See [05-DECISIONS.md](05-DECISIONS.md) D-V4P-01 to D-V4P-13.
