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

# Wave W1 — aha-moment engines (P1)
Status: AI-drafted 13 Dec 2026 (P124), recommended options taken; **not separately approved**. Branch `v4plus/w1-teaching`. Engines only: nothing is visible to coaches until W2 mounts the cards behind the `personalisedSpace` flag (default off).

## In / Out
In: W0 review follow-ups; planner (11.02–11.09, 11.11), Try This (12.01, 12.03–12.08 engine part), roadmap (13.01–13.07), theme and hero copy (2.01, 2.04–2.07, 2.10), Dynamic Experience Engine (context with provenance and lifecycle, card registry, decide, compose, events; 3.01–3.07, 3.09–3.14), flag. Out: screens, avatars, services and migrations (W2); saving a plan to `session_plans` (11.10, W2); the qualified-coach review of the gymnastics pack (needs a human reviewer, before G+1).

## Acceptance criteria (W1)
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W1-01 | an `admin` role, with or without staff | persona derived | coach type academy-employed (D-V4P-14) | w0-followups.test.ts |
| V4P-W1-02 | a fortnightly batch alternating Saturday and Sunday | glance and rhythm computed | 1 class a week, 52 h a year; no "1 and 6 days apart" rhythm; Ananya still 9 a week, 468 h | w0-followups.test.ts |
| V4P-W1-03 | a holiday 63 days ahead on a class day; another 105 days ahead | observations computed | the first is named; the second is ignored (90-day horizon) | w0-followups.test.ts |
| V4P-W1-04 | any launch pack and 30/45/60/90 min | plan built | stage minutes sum to the duration, every stage ≥ 1 min, stages warm-up → main → explore → close | planner.test.ts |
| V4P-W1-05 | drawing template weights 1,3,2,1 and 45 min | plan built | 6, 19, 13, 7 (largest remainder, ties to the later stage) | planner.test.ts |
| V4P-W1-06 | a plan | built | one objective, template materials, 2–3 observation areas, pack curriculum version | planner.test.ts |
| V4P-W1-07 | age band, level, equipment, roadmap week, last 3 templates | plan built | each refines the choice; a filter that empties the list is ignored | planner.test.ts |
| V4P-W1-08 | "Another idea" | pressed | the next template, the same every time | planner.test.ts |
| V4P-W1-09 | an edit to a stage | saved | title/steps/minutes change, total follows; empty, out-of-range, contact or sales text refused | planner.test.ts |
| V4P-W1-10 | an approved plan; a Try This idea | reused / added to next class | same-pack batch only; idea goes first in the explore stage, total unchanged, main ≥ 5 min | planner.test.ts |
| V4P-W1-11 | a coach and a date | Try This picked | hash(coach + date) mod eligible ideas; same answer on repeat; ≥ 5 different ideas in a week | try-this.test.ts |
| V4P-W1-12 | an idea seen 13 days ago / 15 days ago | Try This picked | not repeated / allowed again; all seen → least recently seen, never empty | try-this.test.ts |
| V4P-W1-13 | ≤ 5, ≤ 10, ≤ 20 minutes; age band | Try This filtered | only ideas that fit; none fit → nothing (no crash) | try-this.test.ts |
| V4P-W1-14 | a "not relevant" idea; a physical pack | Try This picked | never shown again; only supervised activities | try-this.test.ts |
| V4P-W1-15 | saved, tried, useful, not relevant | marked | one record per idea, latest state kept, saved list newest first; unknown state refused | try-this.test.ts |
| V4P-W1-16 | Ananya batch a1 (Mon/Wed/Fri) | roadmap built | 4 pack themes in order, 12 real sessions with real dates and labels, templates cycle per week | roadmap.test.ts |
| V4P-W1-17 | cancelled session; one-day batch; no sessions | roadmap built | 11 rows; 4 rows; 4 themed empty weeks | roadmap.test.ts |
| V4P-W1-18 | age 9-12 intermediate variant exists | roadmap built | the more specific variant is used; 3-5 gets the default | roadmap.test.ts |
| V4P-W1-19 | a roadmap row | tapped | that session's plan with its template and real duration; unknown row → nothing | roadmap.test.ts |
| V4P-W1-20 | rename, reorder, replace | edited | dates stay in place, themes move; empty/unsafe text or bad week refused | roadmap.test.ts |
| V4P-W1-21 | drawing, phonetics, gymnastics personas | theme resolved | peach, lavender, mint on #0C1722/#132231 | theme.test.ts |
| V4P-W1-22 | each of the six accents | contrast measured | button text ≥ 4.5:1, body text on base ≥ 4.5:1, accent on base ≥ 3:1 | theme.test.ts |
| V4P-W1-23 | "Return to original look"; a theme preview | chosen | V4 appearance; preview never saved until confirmed, cancel restores | theme.test.ts |
| V4P-W1-24 | known / unknown pack | illustration key asked | pack key / general key | theme.test.ts |
| V4P-W1-25 | coach with / without a name and classes | hero copy built | "Hi Ananya" / "Hi there"; pack headline rotating daily and deterministic; "Your classes are ready" / add-class-days prompt; avatar style never changes the theme | theme.test.ts |
| V4P-W1-26 | Ananya just saved her batches | context built | profession, coach model, lifecycle new, provenance per field (declared overrides marked declared) | today-discovery.test.ts |
| V4P-W1-27 | no class taught / taught 3 days ago / first 70 days ago / not seen 15 days | lifecycle | new / active / established / returning | today-discovery.test.ts |
| V4P-W1-28 | first batch saved | Today composed | celebration "Your classes are ready" first, once only (3.01); plan, Try This, glance, observations exist (3.02) | today-discovery.test.ts |
| V4P-W1-29 | next class exists / none | Today composed | "Monday, 14 Dec · 16:00 · Little Strokes 4 PM" with "Peek at your plan" / "Add your class days to see your next plan" (3.04) | today-discovery.test.ts |
| V4P-W1-30 | Today composed | — | Try This with minutes (3.05), "A month of creativity awaits" (3.06), "Your own page" (3.07), at most 2 insights (3.09) | today-discovery.test.ts |
| V4P-W1-31 | identity and possibilities cards | Today composed | hidden until their screens exist; possibilities eligible only after 3 days or 3 opened cards, "Something to consider", below class work (3.08, 3.10) | today-discovery.test.ts |
| V4P-W1-32 | the same context twice; a phonetics coach | Today composed | identical feed; phonetics theme and roadmap words (3.11) | today-discovery.test.ts |
| V4P-W1-33 | students added; a class taught; a card used | Today recomposed | add-students card goes; next class moves on; the used card drops (3.12) | today-discovery.test.ts |
| V4P-W1-34 | "Not now" / "Show fewer like this" | chosen | hidden 7 / 30 days; class work cannot be hidden (3.13) | today-discovery.test.ts |
| V4P-W1-35 | unmarked attendance, held update, overdue fee | Today composed | urgent items above the hero in that order, zero counts hidden (3.14) | today-discovery.test.ts |
| V4P-W1-36 | any card | built | its action is one of the seven approved navigations | today-discovery.test.ts |
| V4P-W1-37 | a card that throws; an invalid timezone | Today composed | the card is skipped and logged, others render; failing engines are listed in `degraded`, hero still renders | today-discovery.test.ts |
| V4P-W1-38 | a class at 16:00 IST tomorrow, now 23:30 IST | next class ranked | by academy date, not UTC date | today-discovery.test.ts |
| V4P-W1-39 | BatchCreated, SessionTaught, PagePublished, PersonaChanged | emitted | typed delivery, unsubscribe works, a throwing listener never blocks others, unknown events refused | experience-events.test.ts |
| V4P-W1-40 | env on/off, coach preference, nothing | flag read | env wins, then preference, default and anything unexpected off | space-flag.test.ts |

## Acceptance criteria (W2, lane L1 Today UI: W2.1, W2.2, W2.3, W2.12, Today side of W2.14)
Status: AI-drafted 14 Dec 2026 (P130), recommended options taken; **not separately approved**. Branch `v4plus/w2-today-ui`. Visible only with the `personalisedSpace` flag on (default off); with it off Today is exactly V4.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W2-L1-01 | each launch pack × neutral/female/male | avatar drawn | original vector layers only (no photo, no image); default "Not set (neutral)"; unknown style drawn neutral; the prop comes from the pack (2.02, 2.03) | avatars.test.ts, v4plus-today-avatar.test.tsx |
| V4P-W2-L1-02 | the same coach with each avatar style | theme and Today composed | identical theme, hero and cards; only the hair layer differs (presentation never changes theme or content) | avatars.test.ts |
| V4P-W2-L1-03 | an artwork key `<pack>/<slot>`, an unknown pack or prop | illustration drawn | hero → avatar with the pack prop; other slots → pack activity art; unknown → general star (2.06) | avatars.test.ts, v4plus-today-mount.test.tsx |
| V4P-W2-L1-04 | Ananya after her first batch | Today shown | "Hi Ananya. Your classes are ready.", a pack headline, her avatar, small Coach Plus wordmark, peach accent; Neha lavender (2.01, 2.04, 3.03) | v4plus-today-hero.test.tsx |
| V4P-W2-L1-05 | a next class / none | Today shown | "Your next class", day · time · batch, plan title, "Peek at your plan" / "Add your class days to see your next plan" (3.04) | v4plus-today-hero.test.tsx |
| V4P-W2-L1-06 | Try This, roadmap, page, glance, observations | Today shown | "TRY THIS TODAY · N MIN" with "Not now"; "A month of … awaits"; "Your own page"; "A little look at your coaching world"; at most two observations (3.05–3.07, 3.09) | v4plus-today-hero.test.tsx |
| V4P-W2-L1-07 | unmarked attendance, held updates, overdue fees | Today shown | urgent rows above the hero in that order; taps go to the V4 screen for that work (3.14) | v4plus-today-hero.test.tsx, v4plus-today-mount.test.tsx |
| V4P-W2-L1-08 | the 13 stages of MODULE-CONTRACTS section 6 | feed composed | the matrix order and stage heroes (welcome, students only, pack, class time, class complete, welcome back); differences in D-V4P-L1-01/02 | lifecycle-matrix.test.ts |
| V4P-W2-L1-09 | the 5 coach types | feed composed | home tutor: travel after next class; owner: academy team card; academy coach: no page card; part-time: next class plus at most 4 cards, "Fits around your week."; declared types only, never inferred | lifecycle-matrix.test.ts |
| V4P-W2-L1-10 | first class taught 55/56 days ago; 13/14 days unused | lifecycle read | active/established; not returning/returning | lifecycle-matrix.test.ts |
| V4P-W2-L1-11 | flag off; flag on; load fails | Today opened | nothing loaded or drawn; the personalised Today above the V4 tiles; nothing drawn (fail closed) | v4plus-today-mount.test.tsx |
| V4P-W2-L1-12 | every button on the personalised Today | rendered | labelled, at least 44 px high; unknown card types never rendered | v4plus-today-hero.test.tsx |
| V4P-W2-L1-13 | a class ended without attendance, 2 held voice updates, 1 overdue fee | Today loads | "Mark attendance for N classes", "2 updates are waiting for you", "1 fee is overdue" above the hero, in that order (QA M3) | v4plus-today-loader.test.tsx |
| V4P-W2-L1-14 | the load is pending / fails / a card or source fails / a source is empty | Today shown | skeleton marked busy / one error card with "Try again" / that card's error state with "Try again" / that card's empty state; every card type has honest loading, empty and error copy (QA M2) | v4plus-today-states.test.tsx |
| V4P-W2-L1-15 | a stored look, declared coach type, celebration, last visit, dismissals and a first class taught 70 days ago | Today loads | they reach the context (travel card, no repeat celebration, welcome back, established); "Got it" and "Not now" are stored; a failed save keeps the card and says so; optional sources failing never fail the load (QA M1) | v4plus-today-loader.test.tsx, v4plus-today-mount.test.tsx |
| V4P-W2-L1-16 | an academy membership with no or an unknown role | Today loads | the persona is an academy coach (same rule as the app shell), never an owner | v4plus-today-loader.test.tsx |
| V4P-W2-L1-17 | a 3–5 gymnastics batch or a no-equipment football batch, age or equipment unknown | Today composed over 60 days | the plan title and Try This name only ground-level items made for every age band, within open floor space and mats; never plank, bridge or crab football; with a known band and kit, the studios' rule; no safe item → no title, never an unsafe fallback (G+1 safety, P12) | v4plus-today-safety.test.tsx |
| V4P-W2-L1-18 | the signed-in coach with a stored look, declared coach type, celebration, last visit, dismissals and an old first class | Today loads (flag on) | L3's loadPersona, behaviourFromPrefs and loadFirstTaughtAt feed the context; seen, "Got it" and "Not now" save through coach_persona_save (dismissals merged with the stored list); "Make it yours" (44 px) opens L3's persona settings in place and Back reloads Today; no entry when settings cannot open | v4plus-today-loader.test.tsx, v4plus-today-mount.test.tsx |
| V4P-W2-L1-19 | last seen 20 days ago; Today reloads mid-visit; persona read fails; academy coach; a 6–8 or 9–12 batch with no equipment | Today composed | "Welcome back" stays the whole visit and the visit is stored once; no celebration on a read error; celebration stored the first time it shows; no academy-wide first class for an academy coach; still all-ages ground-level content only (no plank, bridge, crab football, strength circuit) | v4plus-today-mount, v4plus-today-loader, v4plus-today-safety tests |
| V4P-W2-L1-20 | a first visit with empty prefs and a late reload; a 13+ batch with no kit; a stated kit of open floor only; a persona read that never answers; the coach name arriving after the academy | Today composed | the celebration stays for the visit ("Got it" still hides it); 13+ on a 3–12 pack gets nothing; no mat items; the error card with "Try again" after the timeout; the hero greets by name once it loads | v4plus-today-mount, v4plus-today-safety tests |

## Acceptance criteria (W2, lane L4: contracts and integrity; W2.11, W2.13, W2.16)
Status: AI-drafted 14 Dec 2026 (P128), recommended options taken; **not separately approved**. Engines and tests only; nothing visible to coaches.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W2-L4-01 | a discipline only, or with age band, level, minutes, per week | `resolveCurriculum` | pack, `curriculumVersion`, objectives, progression, weekly sequence of real template ids, vocabulary, programme text; `missing` names each absent input; same input → same result; unknown discipline → general | contracts/curriculum.contract.test.ts |
| V4P-W2-L4-02 | RosterChanged, RoadmapApproved, PlanApproved, FeedbackApproved, CurriculumUpdateAccepted | emitted | ids and version numbers only; a throwing listener never blocks others | contracts/experience.contract.test.ts |
| V4P-W2-L4-03 | a roadmap built on pack version 1 | the pack improves to version 2 and the coach edits the roadmap | the roadmap keeps version 1 (never changed silently) | contracts/teaching.contract.test.ts |
| V4P-W2-L4-04 | a first saved batch | Pipeline A (`runFirstValue`) runs | celebration first and `celebratedAt` returned once (3.01); plan, Try This, glance, observations, page draft with no further input (3.02); BatchCreated emitted once | pipeline-first-value.test.ts |
| V4P-W2-L4-05 | page draft fails, a listener throws, the time zone is broken, or the context fails | Pipeline A runs | never throws; failures listed in `degraded`; Today still renders (feed null only when the context fails) | pipeline-first-value.test.ts |
| V4P-W2-L4-06 | the same input | Pipeline A runs twice | the same result; the page draft reports "exists", not a duplicate | pipeline-first-value.test.ts |
| V4P-W2-L4-07 | a new `src/` folder in neither list, a V4 file importing a V4+ private file (double quotes or `import()`), a V4+ `*.tsx` or UI entry (`experience/ui.ts`, `identity/avatars/index.tsx`) importing the Supabase client | boundary test | it fails, naming the file | module-boundaries.test.ts |
| V4P-W2-L4-08 | classes on 25 Dec with no academy holiday, or an academy holiday on the same date | observations | one card per date; national: "…on Christmas Day (Friday, 25 Dec), a national holiday."; the academy name wins (4.08, D-V4P-L4-01) | w1-gaps.test.ts |
| V4P-W2-L4-09 | group size 1 | template choice | partner or group templates skipped, never an empty list; other sizes unchanged (11.08, D-V4P-L4-02) | w1-gaps.test.ts |
| V4P-W2-L4-10 | the same card for a drawing coach | opened 12 h ago vs 10 days ago; own-pack vs generic artwork | freshness −150 lowers the score and Try This drops below the roadmap card in the live feed; no pack bonus (the lifecycle matrix order stands); 16.03 Partial (D-V4P-L4-03) | w1-gaps.test.ts |
| V4P-W4-L4-01 | chips and coach words (with or without judgement words, another child's name, nothing at all) | the assistant drafts | coach words verbatim + "We worked on: …"; no judgement the coach did not write; no child name; another child flagged; nothing → no draft; always a draft needing per-child approval (14.04) | feedback-assistant.test.ts |
| V4P-W4-L4-02 | a month and the academy name | report preview built | fictional "Sample child" card labelled "Sample"; approve refused; parent text null; real cards unchanged (14.07) | report-preview.test.ts |
| V4P-W5-L4-01 | a product event with extra keys (child name, page text, counts) or an unknown event, pack, card or a non-id coach id | tracked | only event, coachId, pack, card leave; unknown or text values dropped and counted (16.11) | analytics-events.test.ts |
| V4P-W5-L4-02 | a tracker with batch size, sample rate and queue cap; a throwing or rejecting sink | events tracked | one send per full batch; same coach always in or out of the sample; queue never above the cap; sink failure never reaches the caller (16.11) | analytics-events.test.ts |
| V4P-W5-L4-03 | a batch of events | counted for founders | counts per event only, no coach ids (16.11) | analytics-events.test.ts |
| V4P-W2-L4-11 | gymnastics, ages 6–8, only open floor space (or 13+, any kit) | plan or Try This chosen | no template or idea that needs mats or another age; `safePlan`/`safeTryThis` return null, "Warm-up and observation only" and a "Supervise closely" reason; `buildPlan` refuses (G+1, D-V4P-L4-04) | safety-gate.test.ts |
| V4P-W2-L4-12 | gymnastics with age band or equipment unknown | plan or Try This chosen | only ground-level content (open floor space, mats) made for every age band, marked gated with the "Supervise closely" reason; a pack with only apparatus gives none | safety-gate.test.ts |
| V4P-W2-L4-13 | two or three batches of one subject | prep reuse observation | "Prepare once. Adapt twice." / "Adapt three times." (was "Adapt twice times.") | safety-gate.test.ts |

## Acceptance criteria (W4, lane L6: Growth Engine and teaching continuity, engines only)
AI-drafted 14 Dec 2026 (P131), not separately approved. Engines, service and a NOT APPLIED table candidate; no screen yet (UI rows stay Partial in the register). Decisions D-V4P-L6-01 to 05.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W4-L6-01 (6.01) | a coach's typical week | free windows computed | blocks of 60+ min between 07:00 and 20:00 with no class, Monday first, labelled "Free in Coach Plus (you may be busy)" | possibilities-free-windows.test.ts |
| V4P-W4-L6-02 (6.02–6.09) | a pack, free windows and a month | opportunities listed | pack ideas only, each "to consider" with evidence from the coach's own data; weekend ideas only with a free weekend block; seasonal by month; online only where the pack allows; no demand, earnings, seats or ratings words | possibilities-opportunities.test.ts |
| V4P-W4-L6-03 (6.05) | a physical pack without age band or equipment | trial concept built | 45 min warm-up + observation, "Supervise closely"; full plan once both are set | possibilities-opportunities.test.ts |
| V4P-W4-L6-04 (6.10) | an idea | "Turn into a batch" | name and class length pre-filled; nothing saved | possibilities-opportunities.test.ts |
| V4P-W4-L6-05 (7.01–7.07) | batches, learners, fee, weekly minutes | simulated | enrolments, monthly, annual (Indian grouping), per hour (hidden at 0 h), +1 batch, up to 3 fees; inputs clamped and named; current setup from real data, else labelled assumptions; footer always | possibilities-simulator.test.ts |
| V4P-W4-L6-06 (7.08) | two coaches and anon | scenarios saved | owner-only, no update, limits as 7.01, max 20 per coach with a plain message | possibilities-scenarios-db.test.ts, possibilities-scenarios-service.test.ts |
| V4P-W4-L6-07 (11.12) | a roadmap and the last approved plan | next plan suggested | follows the roadmap week, skips the plan just approved, keeps the approved curriculum version | continuity.test.ts |
| V4P-W4-L6-08 (13.09) | sessions taught in the last roadmap | next roadmap built | unfinished weeks carry over first (with the coach's edits), then the pack roadmap continues | continuity.test.ts |

## Acceptance criteria (W4, lane L4b: Growth UI, screens for 6.01–6.10 and 7.01–7.08)
AI-drafted 14 Dec 2026 (P138), not separately approved. Screens `GrowthStudio`, `OpportunityCard`, `FreeWindows`, `Simulator` (UI entry `src/possibilities/ui.ts`), behind `personalisedSpace`; data only from the L6 engines and the scenario service. Compared with prototype routes `growth` and `simulator`. Not reachable in the app until the `open:possibilities` route mounts them (D-V4P-L4b-01), so the register rows stay Partial. Decisions D-V4P-L4b-01 to 04.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W4-L4b-01 (flag) | flag off | either screen rendered | nothing renders (V4 unchanged) | v4plus-growth-studio, v4plus-growth-simulator |
| V4P-W4-L4b-02 (6.01) | Ananya's week; a fully booked week | Growth studio opens | every free block "Day HH:MM–HH:MM" under "Free in Coach Plus (you may be busy)" and "we only see your Coach Plus schedule"; empty state says no free block of an hour; never "availability" | v4plus-growth-studio.test.tsx |
| V4P-W4-L4b-03 (6.02–6.09) | drawing pack, April | Growth studio opens | every engine idea shown with "to consider" and "Why this idea: <evidence>"; weekend ideas only with a free weekend block; seasonal by month (none in July); trial with each stage and minutes; gymnastics: general trial, "Supervise closely", the not-online reason instead of the online idea | v4plus-growth-studio.test.tsx |
| V4P-W4-L4b-04 (6.10) | a convertible idea | "Turn into a batch draft" tapped | the pre-filled draft (name, typical class length, programme weeks, saved: false) goes to the caller; the trial has no such button | v4plus-growth-studio.test.tsx |
| V4P-W4-L4b-05 (7.01–7.07) | current setup from the schedule | simulator opens and inputs change | "ILLUSTRATIVE MONTHLY REVENUE" ₹45,000; "30 potential enrolments · ₹5,40,000 a year"; each input shows its value and "From your data", "Assumption" or "Changed by you"; ± steppers and typed values recompute; out-of-range values clamped and named; three fee options side by side; per hour hidden at 0 h; "+1 batch" or the 20-batch limit; footer always | v4plus-growth-simulator.test.tsx |
| V4P-W4-L4b-06 (7.08) | a signed-in client; none | save, list, use, delete | name required; shown values and fees saved through the service; list, use and delete; load and limit failures in plain words; no save control without a client | v4plus-growth-simulator.test.tsx |
| V4P-W4-L4b-07 (honest copy, a11y) | all packs and months | screens rendered | no demand, interest, availability, income or profit claim (copyClaimError clean); every control labelled, ≥ 44 px, headings marked, results aria-live | both component tests |

## Acceptance criteria (W5 row 10.14, lane L4b: webpage aggregates, engine + candidate)
AI-drafted 14 Dec 2026 (P138), not separately approved. No screen yet and candidate NOT APPLIED, so the row is Partial. Decisions D-V4P-L4b-05, 06.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W5-10.14-01 | no rows or zero rows | summarised | not shown (no "0 views" card) | page-aggregates.test.ts |
| V4P-W5-10.14-02 | one view, request or question in the last 28 days | summarised | shown: "N page views in the last 28 days", "N requests to join", "Most asked: …" (top 3, plain labels, unknown keys "Other questions") | page-aggregates.test.ts |
| V4P-W5-10.14-03 | rows carrying ip, visitor id, name or phone; bad numbers | summarised | output keys fixed, nothing echoed, bad numbers 0, never NaN | page-aggregates.test.ts |
| V4P-W5-10.14-04 | a guest on a published page | view or FAQ question | +1 in today's row (India date); no identity column exists | page-aggregates-db.test.ts |
| V4P-W5-10.14-05 | unknown token, unpublished page, unknown kind, guest "request" | called | nothing counted, no error (no token probing) | page-aggregates-db.test.ts |
| V4P-W5-10.14-06 | a real join request stored | trigger | +1 request, nothing copied; a coach with no page row still gets the request | page-aggregates-db.test.ts |
| V4P-W5-10.14-07 | other coach, anon, direct writes | read or write | owner-only read; anon 42501; direct insert/update 42501; SECURITY DEFINER with empty search_path | page-aggregates-db.test.ts |

## Acceptance criteria (W4, lane L6 engines 2: scheduling previews and insights from real data, engines only)
AI-drafted 14 Dec 2026 (P131), not separately approved. Pure engines, no screen yet (rows stay Partial). Decisions D-V4P-L6-07 and 08.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W4-L6-09 (4.07) | a class being cancelled | replacements suggested | up to 3 free slots in the same week at the same time and length, nearest first, "for your approval"; no overlap, holiday or past time; nothing created | replacement-slots.test.ts |
| V4P-W4-L6-10 (4.10) | a proposed move, added day or removed day | previewed | weekly classes and hours before and after, overlaps by batch pair (new ones named), "Preview only. Nothing changes until you save."; plain error for an unknown batch, day or time | scenario-preview.test.ts |
| V4P-W4-L6-11 (5.07, 15.09) | taught classes and parent connections | milestones listed | only reached milestones with their real dates; no scheduled, cancelled or future class counted; no score | progressive-dashboard.test.ts |
| V4P-W4-L6-12 (5.08) | attendance, enrolment and fee records | insights built | each kind only after 28 days of its data, else a waiting note; counts and percentages only, no names | progressive-dashboard.test.ts |
| V4P-W4-L6-13 (5.09) | minutes saved per class and weekly classes | estimated | hours a week and a month, labelled "your estimate" with the inputs; 0 minutes asks for input | progressive-dashboard.test.ts |

## Decisions
See [05-DECISIONS.md](05-DECISIONS.md) D-V4P-01 to D-V4P-15, D-V4P-L1-01 to D-V4P-L1-11 and D-V4P-L4b-01 to D-V4P-L4b-04.

# Wave W3.0 — published snapshot of the coach page (lane L5, P127, 14 Dec 2026)
AI-drafted, not separately approved. Requirements 8.12, 16.09; MODULE-CONTRACTS section 5.2. Decisions D-V4P-L5-01 to L5-04.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W3.0-01 | a shared page | the coach saves new text (save_coach_page) | guests still see the published version; the coach sees "unpublished changes" | coach-page-snapshot-db.test.ts |
| V4P-W3.0-02 | a saved draft | publish | the server validator checks every field; all pass → snapshot version + 1, same link if already shared, new link if it was off | coach-page-snapshot-db.test.ts |
| V4P-W3.0-03 | a draft with a roster child's name, a phone number (digits or words), an email, a handle, a street address, a landmark, a PIN or a claim | publish | refused, nothing changes for guests, each failing field gets its error (all at once) | coach-page-snapshot-db.test.ts, coachpage-validate.test.ts |
| V4P-W3.0-04 | the prototype README "Validator limits" strings | validate | each is refused (number-word misspellings, "snap" handle, spaced handle, landmark without place word, praise off the list, lookalike letters) | coachpage-cases.ts (both tests) |
| V4P-W3.0-05 | a published page | a learner is added or renamed so published text names them | that field is removed from the guest view and listed for the coach under "Removed from your page"; a failing Activity takes the page down | coach-page-snapshot-db.test.ts |
| V4P-W3.0-06 | a shared page | unpublish or losing Verified | the snapshot is dropped; the link serves nothing; a shared row without a snapshot never falls back to the draft | coach-page-snapshot-db.test.ts |
| V4P-W3.0-07 | anon, another coach | read or write the snapshot or removal tables | refused or empty; guests get only the six whitelist keys; anon may execute only the two guest reads | coach-page-snapshot-db.test.ts |
| V4P-W3.0-08 | a batch named after a learner | guest opens the page | the batch shows as "Class group" | coach-page-snapshot-db.test.ts |
| V4P-W3.0-09 | one group note for two children, approved for child A only | each parent reads the feed | A's parent sees it on A; B's parent sees nothing | coach-page-snapshot-db.test.ts |
| V4P-W3.0-10 | a shared page | coach taps "Save changes" | draft saved, then the validated publish; if refused, draft kept, parents keep the last version, field errors shown | coachpage-service.test.ts |
| V4P-W3.0-11 | a phone number in any of the 75 non-ASCII decimal-digit scripts (Gujarati, Malayalam, Gurmukhi, Odia…) | publish | refused on the server and in the form; the same verdict on both sides | coachpage-parity-db.test.ts, coach-page-snapshot-db.test.ts |
| V4P-W3.0-12 | a learner name as a possessive without apostrophe, with accents, lookalike letters, or dotted letters (Kabirs, Kábir, Kɑbir, A.a.r.a.v); a Devanagari name | publish | refused; a longer word that only starts with the name passes | coachpage-parity-db.test.ts |
| V4P-W3.0-13 | the prototype's full must-block and must-pass lists, the fixed table and 400 generated mixes | validate on both sides | same verdict (kind) on server and client | coachpage-parity-db.test.ts |
| V4P-W3.0-14 | a mobile number cut across two fields (98765 in About, 43210 in the price note) | publish or save in the form | both fields refused as contact | coachpage-parity-db.test.ts, coachpage-validate.test.ts |
| V4P-W3.0-15 | fields removed by the roster re-check | coach opens the page card | "Removed from your page" lists each field label with its reason; absent when none | tests/component/coachpage-removed.test.tsx |
| V4P-W3.0-16 | a shared row whose published snapshot is missing | guest reads the page's batches | none are served | coach-page-snapshot-db.test.ts |
| V4P-W3.0-17 | a coach with a published page joins another academy's staff | the staff row is added | the page is re-checked against that roster; a field naming one of its learners is removed and listed | coach-page-snapshot-db.test.ts |
| V4P-W3.0-18 | learners "Jo", "Eva" and "Q" | publish text naming each | "Jo" and "Eva" refused (V4 CP-05: two-letter names are caught); a one-letter part is not matched | coach-page-snapshot-db.test.ts, coachpage-validate.test.ts |
| V4P-W3.0-19 | a learner name with any invisible character (Default_Ignorable_Code_Point), any combining mark, or any UTS #39 confusable letter (Cherokee Ꮶ, small capitals ᴋᴀʙɪʀ) | publish | refused; server and client reduce every variant to the same name key (corpora generated from the Unicode properties and confusables.txt) | coachpage-parity-db.test.ts, coach-page-snapshot-db.test.ts |
| V4P-W3.0-20 | ordinary phrases: "Discord-free practice", "Phase 1 is warm-up", "Swim lane 3", "Sales of artwork", "Main Road classes are closed", "1/2 hour warm-up", "Count one two … seven" | validate | all pass on both sides | coachpage-parity-db.test.ts |

# Wave W2 — lane L3: persona store, settings, saved ideas, session plans (W2.5, W2.6, W2.14)
Status: AI-drafted 14 Dec 2026 (P129), recommended options taken; **not separately approved**. Branch `v4plus/w2-persona-data`. Screen ships behind the `personalisedSpace` flag (default off). Database candidates 1800 (edited), 1810, 1820 are NOT APPLIED to `parentplus-dev`.

| ID | Criterion | Requirement | Test |
|---|---|---|---|
| V4P-W2-L3-01 | `coach_persona` stores only what the coach edited; derived values are recomputed; a null resets to suggested; other prefs keys survive | 16.01, 1.10 | coach-persona-db.test.ts, persona-service.test.ts |
| V4P-W2-L3-02 | The five coach types are stored as declared `prefs.coachType`, read by `declaredCoachType()`; unknown values refused by the database and ignored by the reader; never inferred | 1.05 (W2.14) | persona.test.ts, coach-persona-db.test.ts |
| V4P-W2-L3-03 | Settings "Make it yours" lists name, subject, coach type, avatar, theme and language with where each came from; "Change" for the name (the name passes the shared public-text validator `checkPublicText`, src/coachpage: no contact details, claims or a child's name); "Reset to suggested" only on changed values | 1.10 | v4plus-persona-settings.test.tsx |
| V4P-W2-L3-04 | Avatar presentation (female, male, neutral; never inferred) and prop are previewed before saving; avatar never changes the theme | 2.08 | v4plus-persona-settings.test.tsx |
| V4P-W2-L3-05 | A theme preview changes only what is shown until "Save my look"; Cancel restores; "Return to original V4 look" is stored and undoable | 2.10 | v4plus-persona-settings.test.tsx |
| V4P-W2-L3-06 | "Not now" 7 days, "Show fewer like this" 30 days survive a reload; class work cannot be hidden; a failed save keeps the card | 3.13 | experience-dismissals-db.test.ts |
| V4P-W2-L3-07 | Approving saves the plan to that class session, versioned; only a class the coach can see, in the same batch | 11.10 | session-plans-db.test.ts |
| V4P-W2-L3-08 | Only an approved plan of the same pack is reused on another batch; the copy is a draft with its source recorded | 11.11 | session-plans-db.test.ts |
| V4P-W2-L3-09 | "My ideas" lists saved ideas newest first, 25 a page; useful and tried keep an idea saved, not relevant removes it | 12.06, 12.08 | saved-items-db.test.ts |
| V4P-W2-L3-10 | Owner-only: another coach cannot read or write any of these rows; anon has no access; failures return a message, never a crash | 16.01, A8 | all four `*-db` tests |
| V4P-W2-L3-11 | Flag off: the settings screen renders nothing (V4 unchanged); labelled controls of at least 44 px; chip selection exposed as `aria-pressed`; "Loading your look…" while reading when the env flag is on | W2.5 | v4plus-persona-settings.test.tsx |
| V4P-W2-L3-12 | For the M1 lifecycle (lane L1): `behaviourFromPrefs` returns dismissals plus valid `celebratedAt` / `lastSeenAt`; `markCelebrated` and `markSeen` store the time and never throw; a stored time must be a full ISO instant that parses (trailing text, 30 Feb, 25:00 refused by the database and dropped by the readers, so an unreadable `lastSeenAt` never disables "returning"); `loadFirstTaughtAt` returns the earliest non-cancelled class end not after now, owner-scoped, one row | 3.10, 3.11 | experience-behaviour-db.test.ts |

Not in this lane: the screens that call the saved-ideas, session-plan and dismissal services (Try This, plan studio, Today cards: lanes L1 and L2); the `coachModel` mapping and Today differences per coach type (L1); the entry link to "Make it yours" from Profile or Today. Decisions D-V4P-L3-01 to 04 in [05-DECISIONS.md](05-DECISIONS.md).

## W2.10 M15 audit (lane L7, BUILD-PLAN W2.10)
Status: AI-drafted 14 Dec 2026 (P132), **not separately approved**. Audit of existing V4 everyday features against 03-MODULE-SPECS M15 and the founder master list; "P1 audit = a test or a recorded check that the V4 feature is reachable from the V4+ Today; no parallel copies". No screen changes. 15.03 is W4.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W2-M15-01 | Today with the V4+ flag off (default) or on | Today renders | the V4 class card is mounted for every coach and opens Schedule, which hosts attendance, class close, cancel notice and reminders | m15-audit.test.ts |
| V4P-W2-M15-02 | two batches, a paused, an archived and a leaving child | a day's register is read | each batch has its own register from enrolments; the class register uses the same rule; one definition only | m15-audit.test.ts (15.01) |
| V4P-W2-M15-03 | three classes today, one cancelled, one saved | Today loads | active classes in time order with Start class / Open attendance (44 px); a load failure shows retry, never zero | m15-audit.test.ts, v4plus-m15-today-classes.test.tsx (15.02) |
| V4P-W2-M15-04 | attendance saved, one child present, one absent | the coach closes the class | topics, then private notes for present children only, then an in-app group update naming no child; no attendance written | m15-audit.test.ts, v4plus-m15-class-close.test.tsx (15.04) |
| V4P-W2-M15-05 | a class is cancelled with a reason | before and after Send notice | the coach's reason is the notice (shortened only there), nothing is sent until tapped, restore can tell families it is on again | m15-audit.test.ts (15.05) |
| V4P-W2-M15-06 | marks and notes arriving over a month | the monthly report is built | empty says nothing recorded, thin says short update, counts only that month, drops notes naming another child | m15-audit.test.ts (15.06) |
| V4P-W2-M15-07 | an upcoming, a past and a cancelled class | reminders are offered | only the upcoming scheduled class, only on tap, text without any child's name; Today wrap-up counts classes still needing attendance. Opt-in coach reminder settings are device-only in the app; scheduled push server side written but not applied or deployed and not yet synced from the toggles (Partial, D-V4P-L7-02) | m15-audit.test.ts (15.07); coach-reminder-push-rule/handler/db.test.ts |
Decisions D-V4P-L7-01 to D-V4P-L7-04 in [05-DECISIONS.md](05-DECISIONS.md).

# Wave W3 — lane L8: FAQ engine and public chips (W3.3, first slice: 10.04–10.07)
Status: AI-drafted 14 Dec 2026 (P134, lane L8), not separately approved. Module 31 Content & Knowledge (`src/faq`). The editor and `coach_faq` (10.08, migration 1840) follow in a second PR.
## Acceptance criteria (W3.3 slice 1)
- **FAQ-1 (10.05)** `matchIntent(question)` recognises 16 intents (time, fees, learn, age, seats, join, where, bring, duration, contact, experience, qualification, safety, mode, change, size) with at least 30 English, Hinglish and typo phrasings each; whole words after a stop-list; typo tolerance only for unknown words of 5+ letters at edit distance 1 ("change" never reads as "charge"); off-topic questions and questions about the coach as a person return null. Test: `tests/v4plus/faq.test.ts`.
- **FAQ-2 (10.04)** six default chips, in order: when, fees, what is taught, age, seats, how to join; each chip label matches its own intent. The public component `FaqChips` (`src/faq/ui.ts`) renders them as 44 px buttons with `aria-pressed` set explicitly, behind the personalisedSpace flag. Mounting on the public page is W3.2 (lane L5). Test: `tests/component/v4plus-faq-chips.test.tsx`.
- **FAQ-3 (10.06)** `answer(intent, facts)` fills fixed templates only from the published facts it is given (`FaqFacts`, built from the published snapshot, for example `fromSharedPage` over `get_shared_coach_page`); a published custom answer replaces the template for fees, seats and what to bring only; contact, join and batch change always route to the in-app "Express interest" and never show a contact detail.
- **FAQ-4 (10.07)** an empty or blank published field returns "<name> hasn’t added <thing> yet. You can ask <name> using “Ask the coach”." with route askCoach; an unknown question returns "I don’t have that information – ask the coach using “Ask the coach” below."; an unpublished page returns only "This page is not published right now. Please check again later." (fail closed).
- **FAQ-3a (QA #461 H1)** defence in depth: every fact (name, subject, fee note, seats, area, mode, experience, qualifications, learn, themes, days, times, what to bring, custom answers) is re-checked with the shared validator `checkPublicText` (`src/coachpage/index.ts`) before it is said; a fact that trips it (phone in any script, email, link, handle, address, claim) is treated as missing and the reply offers "Ask the coach". `fromSharedPage` drops such fields too. Child names: the server removed them from the published snapshot (W3.0); a guest has no roster.
- **FAQ-4a (QA #461 LOW)** questions are cut to 300 characters before matching (question box `maxLength` 300); a blank coach name reads "The coach … ask the coach"; timings read "Days: … Times: …"; class length counts only as a whole number from 5 to 300 minutes.
- **FAQ-5 (performance)** match plus answer for 64 long, typo-heavy questions runs in one timed call under the shared engine limit (measured 7.07 ms on 14 Dec). Test: `tests/v4plus/perf-budget.test.ts`.

## Acceptance criteria (W3.3 slice 2: 10.08 coach FAQ editor, lane L8)
- **FAQ-6 (10.08, database)** candidate 1840: drafts in `coach_faq` never reach guests; `publish_coach_faq` needs a published page, runs L5's server validator (contact, address, claims, roster child names, a phone number split across answers) over every answer and publishes all or nothing; only fees, seats and what to bring; at most 300 characters; `get_shared_coach_faq(token)` returns published answers only (null when not shared); a learner added later whose name is in a published answer removes it and lists it; unpublishing the page drops published answers; owner-only tables; anon executes only the guest read. Test: `tests/v4plus/faq-db.test.ts`.
- **FAQ-7 (10.08, editor)** `FaqEditor` (src/faq/ui.ts): three answers with the prototype placeholders; "Save answers (draft)" while the page is unpublished, "Save & publish answers" once published; the shared validator (`checkPublicText`, `src/coachpage/index.ts`) blocks a phone number, address or claim before anything is sent; a server field error (child name) shows under that answer and nothing is published; "Not on your page yet" and "Removed from your page" lists; load failure shows an error; behind the personalisedSpace flag. Test: `tests/component/v4plus-faq-editor.test.tsx`.
- **FAQ-8 (10.08, guest)** `fromSharedPage(row, publishedAnswers)` takes the published custom answers (editable intents only), so the chips answer with the coach's own words.
# Wave W4 — lane L3: feedback and family engines (engine only)
Status: AI-drafted 14 Dec 2026 (P129), recommended options taken; **not separately approved**. Branch `v4plus/w4-feedback-engines`. Engines only: no screen calls them yet (rows stay Partial "engine done"). Decisions D-V4P-L3-05 to 08.

| ID | Criterion | Requirement | Test |
|---|---|---|---|
| V4P-W4-L3-01 | Useful ranks up most, saved next (kept after trying); "not relevant" hidden 30 days then ranked last; the newest record by date wins; stable, deterministic, inputs unchanged; bad history ignored | 1.08 | preferences-learning.test.ts |
| V4P-W4-L3-02 | Chips = pack observation dimensions; an approved plan's areas first; no duplicates; at most 8; another pack's plan ignored | 14.02, 14.03 | feedback-chips.test.ts |
| V4P-W4-L3-03 | Prompts are questions naming the class and its first three areas (or "today" without a plan) | 14.03 | feedback-chips.test.ts |
| V4P-W4-L3-04 | Template = chosen real chips + the coach's words; no words, no draft (invisible characters, punctuation, symbols and emoji alone are not words); no praise or rating added | 14.04, 15.03 | feedback-chips.test.ts |
| V4P-W4-L3-05 | Home practice = the easier version of the plan's Try This idea, labelled optional; none for movement packs or without an idea; per-child in-app unapproved draft | 14.05 | home-practice.test.ts |
| V4P-W4-L3-06 | Parent preview: nothing unless the family is connected (V4 families rule); then only that child's approved in-app items (never another child, a draft, WhatsApp or public content); null entries skipped; empty state. Caller contract: withdrawn or edited-after-approval items arrive with approved false, and group text is checked with the coach-page child-name rule before it is passed in | 14.08, A8 | home-practice.test.ts |
| V4P-W4-L3-07 | Weekly plan: Mon welcome (new families only), Wed what we explored (that week's theme or pack theme), Fri one observation per child; drafts, per-child approval, in the app; Monday only; a theme with digits of any script (also circled, via NFKC), a number word, a demand claim (shared copyClaimError) or contact details, a claim or a child's name (shared checkPublicText) is not used; if the pack theme fails too, Wednesday is left out | 14.06 | feedback-weekly-suggestions.test.ts |
| V4P-W4-L3-08 | Each engine under the 50 ms budget for 20 batches | ARCHITECTURE section 17 | perf-budget.test.ts |
## W3.7 and W3.8, lane L10: sharing studio and enquiry wiring (AI-drafted 14 Dec 2026, not separately approved)
| ID | Acceptance | Test |
|---|---|---|
| 3.08 | Teaser "Made for you to share" opens the sharing studio; hidden for coaches without identity assets; "Publish your page to unlock sharing" before publish. Partial: the Today/identity registry card is wired by lanes L1/L2. | sharing-contract, v4plus-sharing-studio |
| 9.11 | Seven formats as a selector (page link, card, DP, group icon, brochure, QR, status), one selected (aria-selected); image formats say the image is coming until lane L9 merges. Partial: the studio is not mounted on a screen yet (L1/L2); its input is `shareSnapshotFrom(get_shared_coach_page result, page link)`, the published record only. | sharing-contract, v4plus-sharing-studio |
| 9.12 | One message per format in English or Hindi from the published snapshot only; a learner name or a contact other than the page link blocks the message with a reason (the shared public-text validator of module 21: lookalike, accented and other-script names, any-script digits, spelled-out emails, bare domains and addresses); only public text may leave the app (share sheet, WhatsApp included); child reports never. | sharing-messages, v4plus-sharing-studio |
| 9.13 | Share sheet where supported, download on the web otherwise; a failure shows "Try again" and "Copy link"; a cancelled sheet is not an error; unpublished page shows no share controls. | sharing-actions, v4plus-sharing-studio |
| 16.10 | Owner and admin manage identity assets; coach and assistant see the teaching studio only and an "academy manages the page" note; unknown role sees nothing (D-V4P-L10-01). | sharing-entitlements, v4plus-sharing-studio |
| 10.09 | Express interest uses the V4 visitor form; with the flag on a consent line naming the coach must be ticked or nothing is sent; flag off unchanged. | enquiry-inbox, v4plus-sharing-enquiry, visitor-v4 |
| 10.10 | A batch tapped on the page preselects that published batch (trial when open, waitlist when full); unknown batch shows the list. Done (P-E1, 15 Dec): each published class time on the V4+ page has "Ask about <class>"; it preselects the batch with the same name (`batchIdForLabel`; the redacted "Class group", unknown or duplicate names select nothing). The page also passes the coach name for the consent line. Fixed on the way: a readable slug (not only a 64-character token) is now a valid page ref in the visitor rules (`validRef`), so the batch list and the request work on `/c/<slug>`. The consent line names the coach from the published page (`loadPublishedCoachName`, anon `get_shared_coach_page`), with "the coach" as fallback. | enquiry-inbox, v4plus-sharing-enquiry |
| 10.11 | Inbox shows "N new requests · M unanswered questions" (counts only) and pages 25 at a time with "Show more requests". Done (P-E1, PROVISIONAL D-PE-01): no question store exists (10.14: no visitor identity kept), so when the host passes no count the inbox counts new requests with no batch and a note (the "Ask the coach" path); a host-supplied count wins; counts only, never text. | enquiry-inbox, v4plus-sharing-enquiry |
| 10.13 | An enquiry is inserted through the anon `submit_visitor_request_v2` path (insert only) and moves into Trial requests, then the V4 trial and family invite path. | enquiry-inbox, visitor-v4 |
| 10.09–10.13 journey | Browser journey with the flag on: guest page → published batch → consent required → request sent (guest never reads requests) → coach inbox shows it with the counts line. Run: `npx playwright test -c testing/v4plus/e2e/playwright.config.ts`. | testing/v4plus/e2e/guest-enquiry.e2e.ts |

# Wave W2 — lane L2: studios, teaching path bridge, page draft prefill (W2.4, W2.7, W2.8)
Status: AI-drafted 14 Dec 2026 (P133, lane L2), recommended options taken; **not separately approved**. Branch `v4plus/w2-studios`. Screens live in `src/space/ui.ts` behind `SpaceGate` (flag `personalisedSpace`, default off); mounting from Today (`open:studio`) is lane L1's, services are lane L3's (PR #447), page wiring is lane L5's.

## Acceptance criteria (W2, lane L2)
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W2-L2-01 | a drawing coach, no age, level or equipment given (1.07) | plan studio opens | a full plan for the class length; no age or equipment questions | studio-model.test.ts, v4plus-studio-plan.test.tsx |
| V4P-W2-L2-02 | a gymnastics coach without both age group and equipment (P12) | plan studio opens | "Specific exercises after two details"; only ground-level (base equipment) templates; "Add age and equipment to use this plan" disabled; after both: "Your group and equipment" and Use this plan | studio-model.test.ts, v4plus-studio-plan.test.tsx |
| V4P-W2-L2-03 | a plan (11.09) | coach edits a stage title, changes length or batch, taps Another idea | the edit is kept in the plan handed over; an empty or blocked title shows the reason; Another idea gives the next template deterministically | v4plus-studio-plan.test.tsx |
| V4P-W2-L2-04 | Try This (12.07) | Save idea, Useful, Tried it, Not relevant, Add to my next class | marks reported; saving keeps the idea on screen; Not relevant shows another; Add hands the idea to the plan, which shows "Try this: …" in the explore stage with the same total minutes | v4plus-studio-try-this.test.tsx, v4plus-studio-plan.test.tsx |
| V4P-W2-L2-05 | Try This on a physical pack before age and equipment | idea chosen | coach-supervised ideas within the base equipment only; "Coach-supervised. Adapt for age and ability." | studio-model.test.ts, v4plus-studio-try-this.test.tsx |
| V4P-W2-L2-06 | the four-week roadmap (13.05) | coach taps Open session plan | that session's plan; a template removed by a newer curriculum shows a message, never a crash | studio-model.test.ts, v4plus-studio-roadmap.test.tsx |
| V4P-W2-L2-07 | the roadmap (13.07) | rename, move up/down, use the suggested theme | edits apply; an empty or blocked theme shows the reason and blocks approval | v4plus-studio-roadmap.test.tsx |
| V4P-W2-L2-08 | Approve my roadmap (13.08) | approved | a new teaching path version (one stage per week) stamped with the curriculum version; sessions linked to their plans; RoadmapApproved {batchId, curriculumVersion, pathVersion}; a hand draft stays a draft | teachingpath-bridge.test.ts |
| V4P-W2-L2-09 | a newer pack version (13.08) | path read | offered as an update only; accepting adds a version with the same stages and emits CurriculumUpdateAccepted | teachingpath-bridge.test.ts |
| V4P-W2-L2-10 | candidate 202612141860 on a disposable database | owner publishes with a curriculum version | stored with the version, never lowered; other coach and anon refused; the parent function's columns unchanged | teachingpath-bridge-db.test.ts |
| V4P-W2-L2-11 | an approved roadmap (13.10) | parent summary built | "This month we explore: …" from approved themes only; edits after approval do not change it until approved again | teachingpath-bridge.test.ts, v4plus-studio-roadmap.test.tsx |
| V4P-W2-L2-12 | Ananya's schedule (5.05, 5.06) | insights screen | metrics, scheduled teaching time, Monday-first bars each labelled ("Monday: 3 classes"), one comparison row per batch; empty schedule invites a first batch; never "availability" | studio-model.test.ts, v4plus-studio-insights.test.tsx |
| V4P-W2-L2-13 | a persona and pack (8.01, 8.04) | page draft made | activity and about prefilled, age group only when given, area and price empty; nothing invented for an unknown subject; no experience claims; own words dropped when they break the text or promise rules; every filled field passes validatePage | studio-page-draft.test.ts |
| V4P-W2-L2-14 | flag off | any studio rendered through SpaceGate | nothing renders (V4 unchanged) | v4plus-studio-plan.test.tsx |
| V4P-W2-L2-15 | QA-452 HIGH 1: gymnastics, 6–8 years, only open floor space (every template needs mats); or 13+ | plan studio | no plan offered, "No plan fits this age group and equipment yet…", Use this plan disabled; with a safe template, only safe ones for every Another idea; engine-level fix tracked as an expected failure for L4 | studio-model.test.ts, v4plus-studio-plan.test.tsx |
| V4P-W2-L2-16 | QA-452 HIGH 2: an added idea (plank, 6–12) or crab football without ball and cones | added, or age changed to 3–5 | refused or dropped from the plan with "This idea does not fit this age group or equipment, so it is not in the plan." | studio-model.test.ts, v4plus-studio-plan.test.tsx |
| V4P-W2-L2-17 | QA-452 MEDIUM: a roadmap-based path edited by hand in the teaching path editor | approved | the new version keeps the curriculum version; sharing uses the versioned publish | teachingpath-bridge.test.ts |
| V4P-W2-L2-18 | QA-452 round 2: gymnastics roadmap for a 3–5 group whose week 3 plan is the 6+ strength circuit | Open session plan | not opened; "This class plan does not fit your group’s age or equipment…"; with nothing known only ground-level all-age plans open | studio-model.test.ts, v4plus-studio-roadmap.test.tsx |
| V4P-W2-L2-19 | QA-452 round 2: three batches with their own age and equipment | switch batch; Reuse for my other batches | the batch's own answers are used; reuse offers only batches the plan is safe for; a gated plan lists no unconfirmed equipment | studio-model.test.ts, v4plus-studio-plan.test.tsx |

| V4P-W2-L2-20 | W2.6 wiring (after #447): plan studio with storage | Use this plan; Reuse for my other batches (11.10, 11.11) | saved as approved to that batch's class (`save_session_plan`); a failure keeps the plan and shows "Could not save the plan. Try again."; no class: "Choose the class this plan is for."; reuse saves drafts only to safe batches with a class and reports skipped ones | v4plus-studio-live.test.tsx |
| V4P-W2-L2-21 | Try This and "Your saved ideas" with storage (12.06, 12.08) | open; Save idea, Useful, Tried it, Not relevant; open My ideas | stored history loaded (a stored not-relevant idea never returns); marks written with the date; load or save failure shown, an idea still offered; saved ideas newest first, 25 a page, Show more ideas | v4plus-studio-live.test.tsx |
| V4P-W2-L2-22 | Roadmap approval wired (13.08, 13.10) | Approve my roadmap | version stored on the device with the curriculum version, shared with parents in the app (versioned publish, falls back to the plain one), RoadmapApproved emitted; a failed share keeps it on the device; a device read failure blocks approval | v4plus-studio-live.test.tsx |
| V4P-W2-PE3-01 (13.10) | a family whose child's class has an approved teaching path, flag on | the Parent app opens | a card "<class>: This month we explore: <approved themes>." shows before the full path; same sentence as the coach side; themes with contact details dropped, max 6 themes of 60 characters; no approved path or flag off: no card; in the app only | tests/v4plus/parent-programme-summary.test.ts, tests/component/v4plus-parent-summary.test.tsx, tests/component/v4plus-parent-app-summary.test.tsx (real ParentApp render) |

Known gap (QA-452 M2): the strictest-rule safety table and the "Supervise: check age and equipment" alternative for coach-written stage and roadmap text are not built here (L7 `gateActivity`, then L4 engine wiring). Rows 11.09, 12.07, 13.05 and 13.07 stay Partial until then.

Decisions: D-V4P-L2-01 to D-V4P-L2-06 in [05-DECISIONS.md](05-DECISIONS.md).


## W5 later packs and lazy loading (lane L7, BUILD-PLAN W5, W5.1)
Status: AI-drafted 14 Dec 2026 (P132), **not separately approved**. Content and engine only; no screen changes.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W5-01 | the nine later packs (football, dance, music, chess, maths, storytelling, yoga, handwriting, tuition) | guards run | no errors; ≥ 4 templates, ≥ 8 activities, ≥ 1 four-week roadmap, 4–6 observation dimensions; concept theme, Try This, plan and roadmap present (12.02) | expertise-packs-later.test.ts |
| V4P-W5-02 | football, dance, yoga | reviewed | every activity supervised, age-banded and equipped; templates list equipment; never online; safety checked (16.02, P12) | expertise-packs-later.test.ts |
| V4P-W5-03 | the registry | a pack is asked for | the nine later packs are fetched once by dynamic import() and kept (frozen) for the session; the launch packs and `general` stay in the first bundle (D-V4P-L7-05); no app screen calls `loadPack` yet, so a later subject shows `general` content until the Today/persona lanes preload it | pack-loader.test.ts, pack-wiring.test.ts |
| V4P-W5-04 | an unknown code, a failed fetch, a wrong code, a pack failing a guard | loaded | `general` is returned with the reason; a failed fetch is retried on the next call (16.02 validated at load) | pack-loader.test.ts |
| V4P-W5-05 | a physical-manifest pack whose file says physical: false | loaded | treated as physical; an unsupervised activity makes it fall back to `general` (strictest rule wins, D-V4P-L7-06) | pack-loader.test.ts |
| V4P-W5-07 | any physical pack | loaded | each template's materials are inside its own equipment (a mats-only coach never sees cones); a leak falls back to `general` | pack-safety.test.ts |
| V4P-W5-08 | text naming a gated skill (roll, beam, handstand, heading, diving, spin) | gated | every matching rule applies: highest minimum age, all required equipment; before age and equipment are known it is blocked with the strictest rule's safe alternative and a "Supervise" line | pack-safety.test.ts |
| V4P-W5-11 | QA P137 findings on #458 | each re-run | strictest rule gives the alternative; gate passes only with known age and kit; case/space-insensitive, unknown subject denied; month plans keep only templates for the requested age band and every roadmap week serves each of its bands; one-leg balances 6+ and sun sequences 8+ by wording; empty, malformed, timed-out or non-string loads fall back to `general`; cached packs frozen; pre-gate lists apply every specialisation rule | pack-review-fixes.test.ts |
| V4P-W5-10 | age and equipment not yet known | content is offered | only the fixed kit (open floor space, mats) and no gated skill; a pack whose smallest kit is apparatus offers nothing pre-gate (fail closed); every physical pack still has pre-gate plans and activities | pack-safety.test.ts |
| V4P-W5-09 | the thirteen packs | loaded | their own content already meets every pack-level safety rule (gymnastics v2: rolls, landings, stations 6+; 3–5 floor-play month) | pack-safety.test.ts |
| V4P-W5-06 | any pack | before switching it on for real coaches | the content review checklist (04-EXPERTISE-PACKS section 6) items 1–6 pass automatically; 7–8 need a named human reviewer | expertise-packs-later.test.ts |
Decisions D-V4P-L7-05, D-V4P-L7-06 in [05-DECISIONS.md](05-DECISIONS.md).

## W5 packs 2: skating and martial arts (lane L7, 14 Dec 2026)
Status: AI-drafted 14 Dec 2026 (P132), **not separately approved**. The founder's Skates and Karate test coaches get their own subjects instead of `general`. Content, safety rules, classifier and an additive database candidate (1870, NOT APPLIED); no screen changes.
| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W5-12 | batch names such as "Roller skating juniors", "Inline skates", "Karate kids", "Taekwondo beginners", "Martial arts" | classified | skating or martial_arts; "martial arts" never counts as drawing's "arts" | pack-skating-martial.test.ts |
| V4P-W5-13 | anything on skates | gated | age 5+ and skates, helmet, knee, elbow and wrist guards; falling practice also mats; backwards 7+, speed and slopes 8+, jumps, ramps, tricks and spins 10+ with a spotter | pack-skating-martial.test.ts |
| V4P-W5-14 | martial arts technique | gated | kicks, punches, blocks 6+ on mats; breakfalls 6+ on mats; throws 12+ with a spotter; sparring or contact 12+ with pads and a mouth guard; head contact never | pack-skating-martial.test.ts |
| V4P-W5-15 | age and kit not yet known | content is offered | only in-shoes balance (skating) and stance, bow and focus (martial arts) on open floor; no skating, kicks, punches, falls, throws or sparring named | pack-skating-martial.test.ts |
| V4P-W5-16 | the database | coach_persona.expertise, session_plans.pack and coach_persona_save get the new codes | accepted; unknown codes still refused; candidate re-applies cleanly | pack-codes-db.test.ts |
Decisions D-V4P-L7-09 to D-V4P-L7-11 in [05-DECISIONS.md](05-DECISIONS.md).


## Acceptance criteria (W4, lane L11: feedback and home-practice screens)
AI-drafted 14 Dec 2026 (P139), not separately approved. Coach screens over the L3 and L4 engines, behind the personalisedSpace flag (flag off: nothing renders and the V4 screens are unchanged). Decisions D-V4P-L11-01..08 in `05-DECISIONS.md`.

| ID | Given | When | Then | Test |
|---|---|---|---|---|
| V4P-W4-L11-01 (14.02, 15.03) | drawing pack, no approved plan | Feedback studio opens | "Make progress visible.", For (one button per child), prompts, Feedback draft (max 1,000 characters), quick areas = pack observation dimensions (at most 8) | tests/component/v4plus-feedback-studio.test.tsx |
| V4P-W4-L11-02 (14.03) | an approved plan for this pack | studio opens | the plan's observation areas come first; "From your approved plan"; prompts name the plan | tests/component/v4plus-feedback-studio.test.tsx |
| V4P-W4-L11-03 (14.04) | coach words and chosen areas for one child | Prepare from my note, then Review before sharing | the coach's words plus a neutral "We worked on" line (only known areas), no judgement, no child name; saved once as a V4 observation draft for that child (status draft); "Saved as a draft…" announced; no send control | tests/component/v4plus-feedback-studio.test.tsx; tests/component/v4plus-feedback-mount.test.tsx |
| V4P-W4-L11-04 (14.04, A8) | a prepared draft | the coach changes the child, the words or an area | the draft is cleared; nothing is saved for any child; a new Prepare uses the current areas | tests/component/v4plus-feedback-studio.test.tsx |
| V4P-W4-L11-05 (14.04, A8) | words naming another child (2-letter parts, plurals, hidden characters, accents, look-alike letters) | Prepare | "This note seems to name another child…", no save; the child's own name parts (shared first name or surname) stay allowed (D-V4P-L11-08) | tests/component/v4plus-feedback-studio.test.tsx; tests/v4plus/feedback-assistant.test.ts |
| V4P-W4-L11-06 (14.04) | no coach words (empty, spaces, zero-width, emoji) | Prepare | "Write what you saw first. Nothing is written for you."; no save | tests/component/v4plus-feedback-studio.test.tsx |
| V4P-W4-L11-07 (14.06) | a week and the pack (roadmap optional) | weekly card renders | "This week’s family updates (suggestions)": Mon welcome (new families only), Wed what we explored, Fri one observation per child; suggestions only; a theme failing the shared public-text check is held with a message; a non-Monday shows an alert | tests/component/v4plus-feedback-family.test.tsx |
| V4P-W4-L11-08 (14.05) | a plan with a Try This idea; a movement pack | home practice card | the easier version, "Sent in the app only, after you approve it", saved as an unapproved in-app draft for that child; movement packs explain why there is none | tests/component/v4plus-feedback-family.test.tsx |
| V4P-W4-L11-09 (14.08, A8) | items for several children, drafts, WhatsApp, empty text, text naming another child | coach-side parent preview for one child | only that child's approved in-app items; held items counted; not connected → the V4 message only; loading and error with Try again | tests/component/v4plus-feedback-family.test.tsx; tests/component/v4plus-feedback-mount.test.tsx |
| V4P-W4-L11-10 (14.07) | a month and the academy name | report preview renders | a "Sample" card from made-up records (only known areas), "can never be approved or sent", no buttons; a malformed month shows an alert | tests/component/v4plus-feedback-studio.test.tsx |
| V4P-W4-L11-11 (a11y, perf) | studio and cards | rendered; 400 children and 2,000 items | buttons ≥ 44 px, labels and aria-pressed, text contrast ≥ 4.5:1; view-models under 50 ms | tests/component/v4plus-feedback-studio.test.tsx; tests/v4plus/perf-budget.test.ts |
| V4P-W4-PE2-01 (14.03) | a class with an approved saved plan (newest approved, this class only) | Post update opens, flag on | areas and prompts come from the plan first; "From your approved plan"; no plan, a draft, another subject or a failed lookup shows the pack areas; flag off: no lookup | tests/v4plus/approved-plan-source.test.ts, tests/component/v4plus-feedback-plan.test.tsx |
| V4P-W4-PE2-02 (14.05) | an approved plan with a Try This idea; the coach picks a child | "Save home practice draft for <child>" | one unapproved in-app draft observation for that child only (existing saveObservation draft); the family sees it only after the coach approves it in the V4 flow; movement classes explain why there is none; a failed save keeps nothing and can be retried; no send, no WhatsApp | tests/component/v4plus-feedback-plan.test.tsx |
| V4P-W4-PE2-03 (A8) | a slow plan lookup for class A, coach switches to class B | B opens | only B's plan is used | tests/component/v4plus-feedback-plan.test.tsx |
| V4P-W2-L302-01 | a coach with no page and a readable persona, flag on | Today loads | one private draft is saved from the pack and persona through the existing save_coach_page; area, price and age empty; never published (3.02) | ensure-page-draft.test.ts, v4plus-today-page-draft.test.tsx |
| V4P-W2-L302-02 | a page with any text, a shared or published page | Today loads | nothing is saved; a failed read, a refused save or a missing client writes nothing and never breaks Today | ensure-page-draft.test.ts, v4plus-today-page-draft.test.tsx |
