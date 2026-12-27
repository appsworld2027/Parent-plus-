# Coach Plus V4+ — Module specifications and acceptance criteria

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Status: AI-drafted 13 Dec 2026, not separately approved. One row per requirement of the founder's master list (173). Each row gives the acceptance criterion a test must prove. Test file names are the plan; a row is PASS only when the named test exists and passes. Phase column: P0–P4 (see [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md)). Fictional data only.
Shared fixtures (in `tests/v4plus/fixtures.ts`): **Ananya** drawing, 3 batches (4, 5, 6 PM) Mon/Wed/Fri, 60 min, Asia/Kolkata; **Neha** phonetics, 1 batch Mon 4 PM; **Arjun** gymnastics, 2 batches Tue/Thu; **Blank** coach with no batch.

## M1 Persona engine — `src/persona`, `src/curriculum` (tests `tests/v4plus/persona.test.ts`, `expertise-classifier.test.ts`)
Problem: personalise without asking the coach to describe themselves. Rule: persona is derived, never a mandatory form; every derived value shows its source and can be changed or reset.
| ID | Acceptance criterion | Phase |
|---|---|---|
| 1.01 | Persona holds display name (first name from profile; editable, 1–40 chars), expertise list, optional avatar style (female, male, neutral; default neutral). | P0 |
| 1.02 | `classifyExpertise(text)` maps batch names, activity and about text to one of the pack codes using keywords and synonyms (English and common Hinglish, e.g. "drawing", "art", "sketch", "chitrakala" → drawing). Unknown text → `general`. | P0 |
| 1.03 | Specialisation detected when named (watercolour, classical dance, Jolly Phonics, rhythmic gymnastics); stored as a free label under its pack. | P0 |
| 1.04 | Several expertise codes allowed; primary = the code with most active batches (ties: earliest batch). Each batch carries its own code for plans. | P0 |
| 1.05 | Coach type derived: owner with staff → academy owner; staff role coach → academy-employed; else independent. Editable. | P0 |
| 1.06 | `derivePersona(profile, batches)` returns a full persona from the first batch alone; no field is required. | P0 |
| 1.07 | Extra questions (age band, level, equipment) are asked only inside the feature that uses them and are optional; skipping keeps the feature working. | P1 |
| 1.08 | Saved, tried, useful and dismissed signals change ranking of later suggestions (dismissed hidden 30 days; useful ranked up). | P3 |
| 1.09 | Language preference (English default; Hindi in P4) selects pack copy and share messages; missing translation falls back to English, never blank. | P4 |
| 1.10 | Settings screen lists each derived value with "Change" and "Reset to suggested"; reset restores the derived value. | P1 |

## M2 Theme and avatar — `src/identity/theme.ts`, `src/identity/avatars/` (tests `theme.test.ts`, `tests/component/v4plus/avatar.test.tsx`)
Rule: personalise accent, illustration and copy within V4 tokens; never change layout, navigation or text colours below AA.
| ID | Acceptance criterion | Phase |
|---|---|---|
| 2.01 | After the first batch the pack theme applies on next render (drawing peach, phonetics lavender, gymnastics mint …); no extra step. | P1 |
| 2.02 | Avatar library: original SVG illustrations, at least 3 styles (female, male, neutral) per launch pack; no photos; no AI-generated face. | P1 |
| 2.03 | Avatar props (brush, letter card, cone, ball …) come from the pack. | P1 |
| 2.04 | Hero shows "Hi <first name>", pack headline (e.g. "Little strokes. / Big imagination."), avatar and "Your classes are ready". | P1 |
| 2.05 | Accent colours chosen from the V4 palette (#F5C6A2 peach, #CDBBEB lavender, #AEDFC8 mint, #F2D58A gold, #F1B9C7 rose, #3ABEFF sky) on the #0C1722/#132231 base; contrast ≥ 4.5:1 for text on accent buttons. | P1 |
| 2.06 | Activity cards, icons and illustrations are keyed by pack; unknown pack uses general illustrations. | P1 |
| 2.07 | Motivational copy comes from the pack's copy set; rotates daily, deterministic per coach and date. | P1 |
| 2.08 | Coach can change avatar style, prop and theme; preview before save. | P1 |
| 2.09 | The chosen theme and avatar are read by Today, page, card, DP, brochure (one source: persona). | P2 |
| 2.10 | "Return to original look" restores the V4 appearance; theme preview does not save until confirmed. | P1 |

## M3 Today activation — `src/experience/` (tests `today-discovery.test.ts`, `tests/component/v4plus/today-hero.test.tsx`, `e2e` V4+ journey)
Rule: Today teases; studios explain. Order (flag on): urgent operational items (existing NeedsYou) → hero → next class → Try This → roadmap teaser → page teaser → glance → observations → possibilities teaser.
| ID | Acceptance criterion | Phase |
|---|---|---|
| 3.01 | First batch saved → one-time celebration "Your classes are ready" (shown once per coach; dismissed state stored). | P1 |
| 3.02 | Immediately after, next-class plan, Try This, glance, observations and page draft exist without further input. | P1 |
| 3.03 | Hero uses coach name, avatar and pack headline; Coach Plus wordmark small. | P1 |
| 3.04 | Next class card shows day, time, batch and plan title; "Peek at your plan" opens the plan. No class scheduled → "Add your class days to see your next plan". | P1 |
| 3.05 | Try This card shows today's idea with duration; opens the idea screen. | P1 |
| 3.06 | Roadmap teaser "A month of <theme> awaits" opens the roadmap. | P1 |
| 3.07 | Page teaser "Your own page" opens the page preview (draft or shared). | P1 |
| 3.08 | Identity teaser "Made for you to share" opens the sharing studio (P2; hidden until built). | P2 |
| 3.09 | Insight cards show one-line observations (max 2 on Today) and open the insights screen. | P1 |
| 3.10 | Possibilities teaser appears only after 3 days of use or 3+ opened cards, never above class work, label "Something to consider". | P3 |
| 3.11 | Feed rotates by expertise and upcoming class; same input → same feed (deterministic). | P1 |
| 3.12 | Feed changes when students are added, a class is taught or a card is used (state-driven tests). | P1 |
| 3.13 | Each discovery card can be dismissed ("Not now") and stays hidden for 7 days; "Show fewer like this" for 30. | P1 |
| 3.14 | Any urgent class item (unmarked attendance for a class that ended, held update, fee overdue) renders above the hero. | P1 |

## M4 Schedule observations — `src/insights/schedule.ts` (tests `schedule-insights.test.ts`)
Rule: only facts from scheduled sessions; free time in Coach Plus is "unscheduled", never "available".
| ID | Acceptance criterion | Phase |
|---|---|---|
| 4.01 | Consecutive sessions with gap < 10 min on the same day → "A little breathing room?" naming the batches (or "Two <batch> classes" for one batch) and the days, once. | P0 |
| 4.02 | Overlapping sessions → conflict observation naming both batches and the date (own rule: `weekWarnings` deliberately ignores same-academy batch overlaps, which V4+ must show). | P0 |
| 4.03 | Weekly load: sessions, hours, per-day distribution for the coming week. | P0 |
| 4.04 | Monthly variation: count sessions per calendar month for the next 3 months from the repeat pattern; if counts differ, explain ("12 in January, 13 in March, because some months have more Mondays"). | P0 |
| 4.05 | Rhythm: gap in days between recurring sessions of a batch (e.g. Mon/Wed/Fri → 2, 2, 3). | P0 |
| 4.06 | Cancellation impact: cancelled sessions this month and how many remain. | P0 |
| 4.07 | Replacement suggestions: up to 3 unscheduled slots in the same week at the same time of day, labelled "for your approval"; nothing is created. | P3 |
| 4.08 | Holiday conflicts: sessions on academy holidays (and national holidays list) are flagged. | P0 |
| 4.09 | Preparation reuse: ≥ 2 batches with the same expertise and (if known) same level → "Prepare once. Adapt three times." | P0 |
| 4.10 | Scenario preview: given a proposed change (move a batch, add a day), show new weekly hours and conflicts without saving. | P3 |
| 4.11 | Observations recompute when sessions, batches or holidays change (pure function of inputs). | P0 |

## M5 Coaching at a glance — `src/insights/glance.ts` (tests `glance.test.ts`)
Rule: projections are labelled "scheduled", exclude holidays and cancellations only when known, and say so.
| ID | Acceptance criterion | Phase |
|---|---|---|
| 5.01 | Batches count (active, not archived) and scheduled sessions per week. | P0 |
| 5.02 | Weekly hours = sum of session durations in a typical week (to one decimal). | P0 |
| 5.03 | Monthly outlook: average sessions per month = weekly × 52 / 12 rounded (9 → 39). | P0 |
| 5.04 | Annual projection = weekly scheduled minutes × 52 ÷ 60, rounded (3 h × 3 days → 468 h; exact minutes, not the rounded weekly hours) with the line "Your potential scheduled teaching time over 52 weeks". | P0 |
| 5.05 | Distribution across weekdays for the week view (bars). | P1 |
| 5.06 | Batch comparison: frequency, time, duration per batch. | P1 |
| 5.07 | Milestones only from real events (first class taught, 10 classes, first parent connected); never from projections. | P3 |
| 5.08 | Attendance, enrolment and fee insights appear only when at least 4 weeks of data exist. | P3 |
| 5.09 | Time-saving estimator uses only the coach's own inputs; labelled "your estimate". | P3 |
On Today the card is titled "A little look at your coaching world".

## M6 Expansion opportunities — `src/possibilities/opportunities.ts` (tests `opportunities.test.ts`)
Rule: "to consider", never "demand". No local market claims.
| ID | Acceptance criterion | Phase |
|---|---|---|
| 6.01 | Unscheduled windows: weekday or weekend blocks ≥ 60 min between 07:00 and 20:00 with no session, labelled "Free in Coach Plus (you may be busy)". | P3 |
| 6.02 | Weekend programme ideas from the pack. | P3 |
| 6.03 | One-to-one idea from the pack. | P3 |
| 6.04 | Two- and four-week programme ideas from the pack. | P3 |
| 6.05 | Trial class concept: a 30–45 min plan built from the pack's intro session. | P3 |
| 6.06 | Seasonal ideas filtered by month (summer camp in Apr–May, Diwali in Oct–Nov). | P3 |
| 6.07 | Advanced programme idea per pack. | P3 |
| 6.08 | Online/hybrid only where the pack allows (not for gymnastics). | P3 |
| 6.09 | Complementary class ideas from the pack's related list. | P3 |
| 6.10 | "Turn into a batch" opens the existing add-batch form pre-filled (name, duration); nothing saves until the coach saves. | P3 |

## M7 Growth simulator — `src/possibilities/simulator.ts` (tests `simulator.test.ts`)
| ID | Acceptance criterion | Phase |
|---|---|---|
| 7.01 | Inputs: batches 1–20, learners per batch 1–40, monthly fee ₹0–₹50,000; outputs recompute on change. | P3 |
| 7.02 | Potential enrolments = batches × learners. | P3 |
| 7.03 | Fee scenarios: up to 3 fee values side by side. | P3 |
| 7.04 | Monthly gross = enrolments × fee; annual = × 12; Indian grouping (₹45,000; ₹5,40,000). | P3 |
| 7.05 | Gross per scheduled hour = monthly gross ÷ monthly hours; hidden when hours = 0. | P3 |
| 7.06 | "Add one batch" shows the difference. | P3 |
| 7.07 | Current setup pre-fills batches from real data; learners and fee are assumptions unless real data exists, and say which. | P3 |
| 7.08 | Save scenario (owner-only table). | P3 |
Footer always: "Scenario calculation only. Not actual enrolments, income or profit."

## M8 Personal webpage — extend `src/coachpage` (tests `coach-page-v4plus.test.ts`, DB `coach-page-v4plus-db.test.ts`)
Rule: existing CP-01..14 rules stay (unlisted token, Verified gate, area only, no children, no contact). V4+ adds theme, avatar, programmes, published timings and FAQ.
| ID | Acceptance criterion | Phase |
|---|---|---|
| 8.01 | Draft is pre-filled from persona and pack (activity, about suggestion, age group if known); fields not known stay empty. | P1 |
| 8.02 | On publish the coach gets a stable link (token kept across edits; new token only on "Make a new link"). Readable slug: D-V4P-03. | P2 |
| 8.03 | Page uses coach theme, avatar and pack imagery. | P2 |
| 8.04 | Introduction suggestion from pack template with the coach's own words; editable; never claims experience. | P1 |
| 8.05 | Optional experience, qualifications, philosophy; empty → section hidden. | P2 |
| 8.06 | Programme showcase: approved programmes (name, learning outcomes from roadmap themes). | P2 |
| 8.07 | Batch showcase: days and times of batches the coach ticks "show on page"; never child counts; seats shown only if the coach enters them. | P2 |
| 8.08 | Gallery: only coach-approved illustrations or coach-uploaded non-child images (child photos refused by an explicit confirmation and no faces policy; P2 ships illustrations only). | P2 |
| 8.09 | Teaching mode: online, offline, home tutoring; area only. | P2 |
| 8.10 | In-app editor with field errors (reuses `validatePage`). | P1 |
| 8.11 | Live preview shows exactly the public render (same component, preview flag). | P1 |
| 8.12 | Publish and unpublish; losing Verified unpublishes (existing CP rule). | P2 |
| 8.13 | Timings on the page come from live batches through the whitelist function, so edits show without republishing; text fields change only on save. | P2 |
| 8.14 | Fast mobile page, Open Graph preview (title, activity, theme image), `index,follow` for a published slug page; drafts and unpublished pages `noindex` (D-V4P-03, decided 14 Dec 2026). | P2 |

## M9 Identity and sharing studio — `src/identity/assets/` (tests `assets.test.ts`, `qr.test.ts`)
Rule: assets are generated on the device from persona + approved page fields; no child data, no member counts, no invented facts; downloaded files do not update themselves (the link is the live source).
| ID | Acceptance criterion | Phase |
|---|---|---|
| 9.01 | Visiting card (1050×600 SVG → PNG): name, activity, area, days and times, QR when published. | P2 |
| 9.02 | WhatsApp DP 640×640 with all content inside the central circle (circle-safe test). | P2 |
| 9.03 | Group icon 640×640 with batch or academy name, no member count. | P2 |
| 9.04 | Group welcome image: welcome text, no promotion, no fees. | P2 |
| 9.05 | Brochure PDF (A4, 2 pages) from page fields and roadmap themes; editable fields before export. | P2 |
| 9.06 | Parent welcome kit: class times, what to bring (pack), expectations, how updates arrive in Parent Plus. | P2 |
| 9.07 | Announcement poster (optional, "for when you want to reach more people"); fees only if the coach typed them. | P2 |
| 9.08 | Status creative 1080×1920. | P2 |
| 9.09 | QR encodes the published page URL; decode round-trip test; no QR before publish. | P2 |
| 9.10 | Branded QR keeps the quiet zone and ≥ 4:1 module contrast; decode test passes. | P2 |
| 9.11 | Format selector: page link, card, DP, group icon, brochure, QR, status. | P2 |
| 9.12 | Share message per format in the chosen language; guards pass (no child, no contact other than the link). | P2 |
| 9.13 | Download (web) and system share sheet where supported; failure shows a retry and "Copy link". | P2 |
| 9.14 | After profile edits, assets show "Update available" and regenerate on tap. | P2 |
WhatsApp facts (from the concept): a personal account is enough; the coach sets images and pins messages by hand; no native "group cover" is promised.

## M10 Parent journey, FAQ, enquiries — `src/faq`, reuse `src/visitors`, `src/trials` (tests `faq.test.ts`, DB `faq-db.test.ts`)
Rule: answers come only from approved public fields; missing → "Ananya has not added this yet. You can ask her directly." No LLM.
| ID | Acceptance criterion | Phase |
|---|---|---|
| 10.01 | Guest opens the page without sign-in or install. | P2 |
| 10.02 | Programmes browsable. | P2 |
| 10.03 | Published timings browsable. | P2 |
| 10.04 | Default questions shown as chips (when, fees, what taught, age, seats, how to join). | P2 |
| 10.05 | Intent matcher: ≥ 30 phrasings per intent incl. Hinglish ("fees kitni hai"); typo tolerance (edit distance 1 on words ≥ 5 letters). | P2 |
| 10.06 | Answer composer fills templates only from published fields. | P2 |
| 10.07 | Unknown intent or empty field → missing-information reply plus "Ask the coach". | P2 |
| 10.08 | Coach FAQ editor: add or edit answers; custom answers pass contact and child guards. | P2 |
| 10.09 | Express interest uses the existing visitor request form (minimal fields, consent line). | P2 |
| 10.10 | Preferred batch selectable from published batches. | P2 |
| 10.11 | Coach inbox shows new requests (existing `VisitorRequestsCard`) plus unanswered questions count. | P2 |
| 10.12 | Contact channels shown only if the coach enabled them (in-app request by default). | P2 |
| 10.13 | Accepted request → existing trial and family invite path. | P2 |
| 10.14 | Aggregate counts only (views, requests, top questions) when ≥ 1 real event; no visitor identity stored. | P4 |

## M11 Next-class plan — `src/teaching/planner.ts` (tests `planner.test.ts`)
| ID | Acceptance criterion | Phase |
|---|---|---|
| 11.01 | `nextSession(sessions, now)` = earliest scheduled, not cancelled, starting after now. | P0 |
| 11.02 | Plan built from the batch's pack session templates. | P1 |
| 11.03 | Stages scale to duration (30, 45, 60, 90 min); stage minutes sum to the duration. | P1 |
| 11.04 | One learning objective per plan. | P1 |
| 11.05 | Stages: warm-up, main, explore or practice, close. | P1 |
| 11.06 | Materials list from the template. | P1 |
| 11.07 | 2–3 observation areas (these feed M14 chips). | P1 |
| 11.08 | Optional age band, level, group size, equipment refine the template choice. | P1 |
| 11.09 | Edit any stage; "Another idea" picks the next template deterministically. | P1 |
| 11.10 | Approve saves the plan to that session (`session_plans`). | P1 |
| 11.11 | Reuse: an approved plan can be applied to another batch with the same pack. | P1 |
| 11.12 | Continuity: the next suggestion follows the roadmap week and the last approved plan. | P3 |
Safety (P12): physical packs show specific exercises only when age band and equipment are set; else warm-up, observation and "Supervise closely" note.

## M12 Try This Out — `src/teaching/tryThis.ts` (tests `try-this.test.ts`)
| ID | Acceptance criterion | Phase |
|---|---|---|
| 12.01 | One idea per day per coach, deterministic (hash of coach id + date), not repeated within 14 days. | P1 |
| 12.02 | Library: ≥ 15 activities per launch pack, ≥ 8 per later pack. | P0/P4 |
| 12.03 | Filter by minutes available (≤ 5, ≤ 10, ≤ 20). | P1 |
| 12.04 | Objective, preparation, steps. | P1 |
| 12.05 | Easier and harder variations. | P1 |
| 12.06 | Save to "My ideas". | P1 |
| 12.07 | "Add to next class" inserts it into the plan's explore stage. | P1 |
| 12.08 | Mark useful, tried, not relevant (feeds 1.08). | P1 |

## M13 Monthly roadmap — `src/teaching/roadmap.ts`, extend `src/teachingpath` (tests `roadmap.test.ts`)
| ID | Acceptance criterion | Phase |
|---|---|---|
| 13.01 | Four weekly themes from the pack, sessions = real sessions in the next 28 days (e.g. 12 for Mon/Wed/Fri). | P1 |
| 13.02 | Each session row carries its real date. | P1 |
| 13.03 | Weekly themes from the pack roadmap. | P1 |
| 13.04 | Progressive order (week 1 basics → week 4 bring together). | P1 |
| 13.05 | Tap a session → its plan (M11). | P1 |
| 13.06 | Age and level choose the roadmap variant. | P1 |
| 13.07 | Edit, reorder, replace themes. | P1 |
| 13.08 | Approve links plans to sessions; approved roadmap becomes a teaching path version (existing approve/version rules TP-05..07). | P1 |
| 13.09 | Next roadmap continues from completed sessions. | P3 |
| 13.10 | Parent summary uses only approved themes; reaches parents in-app through the existing teaching path parent view. | P2 |
Caption: "A proposed <pack> roadmap, not an assessment of student abilities."

## M14 Observation and parent communication — extend `src/voice`, `src/observations`, `src/learning` (tests `feedback-chips.test.ts`)
| ID | Acceptance criterion | Phase |
|---|---|---|
| 14.01 | Each pack defines 4–6 observation dimensions. | P0 |
| 14.02 | Quick chips on the feedback screen from those dimensions. | P3 |
| 14.03 | If the session has an approved plan, its observation areas are first. | P3 |
| 14.04 | Chips + coach words go through the existing draft → per-child approval path; the assistant never adds a judgement the coach did not make. | P3 |
| 14.05 | Optional home practice from the plan, sent in-app only. | P3 |
| 14.06 | Weekly communication suggestions (what to tell families) as drafts. | P3 |
| 14.07 | Report preview uses clearly fictional sample data and the label "Sample". | P3 |
| 14.08 | Parent experience preview reuses the V4 "what this parent sees" screen. | P3 |
Child-specific feedback never appears on the page, assets or WhatsApp (A8).

## M15 Prepared workspace (audit of existing V4 features)
| ID | Acceptance criterion | Existing | Phase |
|---|---|---|---|
| 15.01 | Register per batch | `src/roster`, `src/classes` | P1 audit |
| 15.02 | Attendance-ready sessions | `TodayClasses`, attendance | P1 audit |
| 15.03 | Feedback templates from pack dimensions | `src/observations` + M14 | P3 |
| 15.04 | Smart class closure | `ClassCloseKit`, wrap-up | P1 audit |
| 15.05 | Cancellation toolkit | `cancel.ts`, `cancelNotice.ts` | P1 audit |
| 15.06 | Monthly reports workspace | `src/reports` | P1 audit |
| 15.07 | Contextual reminders | `classReminder.ts`, push | P1 audit |
| 15.08 | Reusable batch templates | `repeat.ts`; pack defaults | P3 |
| 15.09 | Achievement tracker without completion scores | M5.07 | P3 |
P1 audit = a test or a recorded check that the V4 feature is reachable from the V4+ Today; no parallel copies.

## M16 Platform capabilities
| ID | Acceptance criterion | Phase |
|---|---|---|
| 16.01 | `coach_persona` is the one source for persona; derived values recomputed, edited values stored. | P0 |
| 16.02 | Packs are versioned typed data, validated at load; content review checklist per pack. | P0 |
| 16.03 | Recommendation engine: scored, deterministic ranking (relevance to next class, pack, freshness, feedback). | P1 |
| 16.04 | Personalisation rules engine: theme, copy, card eligibility as pure functions. | P0 |
| 16.05 | Template library for page, brochure, card, plans. | P2 |
| 16.06 | Asset engine: SVG templates rendered to PNG/PDF client-side with free libraries. | P2 |
| 16.07 | Public page served by the existing app route through a SECURITY DEFINER whitelist function. | P2 |
| 16.08 | Sync: page timings and assets read live data; stale assets flagged. | P2 |
| 16.09 | Public fields and private data stored apart; RLS owner-only on V4+ tables; anon only through whitelist functions. | P0 |
| 16.10 | Entitlements: owner manages identity assets; staff coach sees teaching studio only. | P2 |
| 16.11 | Analytics: activation, discovery, useful actions, retention events; no child or page text. | P4 |
| 16.12 | Content safety controls: copy guards, fabrication guard, physical safety gate; run in `npm run check`. | P0 |

## Requirement count check
M1 10 · M2 10 · M3 14 · M4 11 · M5 9 · M6 10 · M7 8 · M8 14 · M9 14 · M10 14 · M11 12 · M12 8 · M13 10 · M14 8 · M15 9 · M16 12 = **173**.
