# Coach Plus V4+ — Expertise packs

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product. Screens, flows, copy and priorities here are history; the subject packs and their safety limits still apply.

Status: AI-drafted 13 Dec 2026, not separately approved. Packs are how one app engine feels made for twelve professions. A pack is typed content, not code paths: adding a subject means adding a data file and passing the guards.

## 1. Mental model
Think of the app as a theatre and each pack as a play's script and costume box. The stage (engines, screens) never changes; the pack supplies words, colours, props, activities and plans. Engineers build the stage once; content editors add packs.

## 2. Pack schema (TypeScript type `ExpertisePack` in `src/curriculum/types.ts`)
| Field | Content | Used by |
|---|---|---|
| `code`, `version`, `label` | `drawing`, `1`, "Drawing" | everywhere |
| `keywords`, `specialisations` | words and synonyms for the classifier; e.g. watercolour, sketching | M1 |
| `physical` | true for gymnastics, football, dance, yoga | safety gate P12 |
| `theme` | accent key from the V4 palette, mood words ("Creative · Peach · Artistic") | M2 |
| `avatarProps` | prop keys for avatar illustrations | M2 |
| `copy` | hero headline pairs, greeting lines, roadmap title ("A month of creativity awaits") | M2, M3 |
| `sessionTemplates[]` | id, title, objective, stages (kind, minutes weight, steps), materials, observation areas, age bands, levels, equipment | M11 |
| `activities[]` (Try This) | id, title, minutes, objective, preparation, steps, easier, harder, age bands, equipment, supervised flag | M12 |
| `roadmaps[]` | four weekly themes with template ids, per age band or level | M13 |
| `observationDimensions` | 4–6 skill words (e.g. confidence, line control, colour use) | M14 |
| `faqDefaults` | what a child learns, what to bring | M10 |
| `opportunities` | weekend, one-to-one, short programme, seasonal, advanced, online allowed, complementary | M6 |
| `welcomeKit` | what to bring, how classes run | M9 |
| `review` | reviewer note, date, safety checked (true required for physical packs) | 16.02 |

## 3. Guards every pack must pass (tests `tests/v4plus/expertise-packs.test.ts`)
1. Schema valid; ids unique; every roadmap template id exists.
2. Stage weights produce whole-minute plans for 30, 45, 60 and 90 minutes.
3. Copy guard: no banned sales words (marketing, sales, funnel, lead, business setup, monetise); no fabrication phrases (high demand, guaranteed, certified by, best in, rated, students love, limited seats, hurry).
4. No contact details or URLs (`looksLikeContact`).
5. Physical packs: every activity has `supervised: true`, an age band and equipment; `review.safetyChecked` is true.
6. Minimum content: launch packs ≥ 6 session templates, ≥ 15 activities, ≥ 1 roadmap; later packs ≥ 4, ≥ 8, ≥ 1.

## 4. The twelve packs
| Code | Theme | Try This (example) | Next-class plan | Roadmap | Physical | Phase |
|---|---|---|---|---|---|---|
| drawing | Artistic, peach | One circle, five creations | Shapes to characters | Creative discovery | no | P0 |
| phonetics | Playful, lavender | Sound detective | Listening and sound recognition | Sound adventures | no | P0 |
| gymnastics | Athletic, mint | Balance explorer | Body awareness | Movement fundamentals | yes | P0 |
| football | Energetic, mint | Dribbling challenge | Ball control | Football fundamentals | yes | P4 |
| dance | Expressive, rose | Rhythm and freeze | Movement and expression | Rhythm to routine | yes | P4 |
| music | Elegant, sky | Rhythm echo | Listening and rhythm | Musical foundations | no | P4 |
| chess | Intelligent, sky | Find the best move | Tactical patterns | Thinking ahead | no | P4 |
| maths | Curious, gold | Number detective | Visual number concepts | Mathematical discovery | no | P4 |
| storytelling | Imaginative, lavender | Finish the story | Character and expression | Story adventures | no | P4 |
| yoga | Calm, mint | Mindful movement | Breathing and awareness | Mindful foundations | yes | P4 |
| handwriting | Focused, sky | Pattern play | Letter formation | Writing development | no | P4 |
| tuition | Professional, sky | Concept challenge | Subject revision | Progressive learning | no | P4 |
| skating | Free, sky | Statue balance | Balance and gliding | Rolling foundations | yes (high-risk) | W5 packs 2 (founder's Skates test coach) |
| martial_arts | Focused, gold | Ready stance challenge | Stance and control | Respect and technique | yes (high-risk) | W5 packs 2 (founder's Karate test coach) |
| general | Warm, gold | One-minute warm-up | Explore and practise | Steady progress | no | P0 (fallback) |
Football's concept colour "green" and chess's "navy" map to the nearest V4 accent (mint, sky) so all themes stay inside the V4 palette (P9).

## 5. Content authoring rule
Activities are written in plain words for a home tutor, describe what the coach does, and never promise outcomes ("will improve confidence") — they say what to look for ("look for: confident lines"). No copyrighted characters, brands, songs or book text (e.g. no character drawing of a known cartoon; phonics uses generic words, not a branded scheme's scripts; Jolly Phonics may be stored as a specialisation label only).

## 6. Content review checklist (requirement 16.02, every pack, every version)
Added 14 Dec 2026 (lane L7, BUILD-PLAN W5), AI-drafted, not separately approved. A pack version ships only when every automatic item passes; the human items are recorded in the pack's `review` field (`reviewer`, `date`, `safetyChecked`).
| # | Check | How | Who |
|---|---|---|---|
| 1 | Schema, unique ids with the pack prefix, roadmap template ids exist, exactly 4 roadmap weeks | `packGuardErrors`; `expertise-packs-later.test.ts` | automatic |
| 2 | Minimum content (launch 6 / 15 / 1; later 4 / 8 / 1; 4–6 observation dimensions) | `expertise-packs*.test.ts` | automatic |
| 3 | Copy guard: no sales words, no invented demand, results, ratings, credentials or urgency, no contact details or links | `textGuardError` on every shown string | automatic |
| 4 | No outcome promises ("will improve"), no known characters, brands, players, songs or book text | `expertise-packs-later.test.ts` authoring test, then a human read | automatic + reviewer |
| 5 | Physical packs: every activity supervised, age-banded and equipped; templates list equipment and only materials inside that equipment; never online; `safetyChecked` true; every activity or template that names a gated skill meets all matching safety rules (highest minimum age, all required equipment; `src/curriculum/packs/safety.ts`, ported from the prototype SAFETY table) | guards + `packSafetyErrors`; the loader treats a pack as physical if the manifest or the pack says so (strictest rule wins) | automatic |
| 5a | Before age and equipment are known only the fixed kit (open floor space, mats) and ungated content show; each physical pack keeps at least one such plan and activity | `SAFE_PRE_EQUIPMENT`, `preGateTemplates`, `preGateActivities`; `pack-safety.test.ts` | automatic |
| 5b | Physical packs: every activity and every session template also says in words that the coach supervises (the `supervised` flag is invisible to readers; added 16 Dec, lane P203; `packGuardErrors`, `pack-content-review.test.ts`, which also scans all 15 packs for outcome promises and brand names) | guards + test | automatic |
| 6 | Validated at load: a pack that fails any guard never reaches a coach; the coach gets `general` | `loader.ts`; `pack-loader.test.ts` | automatic |
| 7 | Movement safety read by a qualified coach of that discipline (football, dance, gymnastics, yoga) | reviewer name and date in `review.reviewer` | **human, before the pack is switched on for real coaches** |
| 8 | Subject accuracy read by a subject expert (music, chess, maths, storytelling, handwriting, tuition, drawing, phonetics) | as above | human, before launch |
| 9 | A content change raises `version`; approved roadmaps and plans keep their version (MODULE-CONTRACTS curriculum versioning rule) | code review | reviewer |

High-risk packs (skating, martial_arts, added 14 Dec): skating needs skates, helmet and knee, elbow and wrist guards for anything on wheels (5+), mats for falling practice, and has no jumps, ramps, tricks, spins, speed or slopes; martial arts is solo technique into the air or a coach-held pad on mats (6+), with no sparring, throws or head contact in the pack and rules that gate them (sparring and throws 12+ with pads, mouth guard or spotter; head contact never). Both say "needs qualified human coach review before G+1" in `review.reviewer`; like gymnastics, item 7 must be signed before real coaches use them.

Status 14 Dec 2026: all fifteen packs pass items 1–6. Items 7–8 are pending for every pack (`review.reviewer` says "pending qualified-coach review" or "pending subject-expert review"). Packs are fictional-data teaching content, not child data, so building is not blocked (AGENTS.md section 8, 29 Nov 2026).

## 6B. Hindi strings awaiting native review (requirement 1.09)
Founder item: a native Hindi speaker confirms or corrects each string below before Hindi is offered to real coaches. English is the default and the fallback, so nothing is blank meanwhile. Source of truth: `NEEDS_NATIVE_REVIEW` in `src/identity/strings.ts`.
- [ ] Picker label "Hindi (हिन्दी)" (`src/space/PersonaSettings.tsx`).
- [ ] `asset.classes`, `asset.timingsTbc`, `asset.scanDetails`, `asset.scanPage`, `asset.welcome`, `asset.welcomePrivate`, `asset.with`, `asset.withBoth` (card, group icon, welcome, poster and status images).
- [ ] General-pack headline pairs `headline.general.1` and `headline.general.2` (`src/identity/headlines.ts`). Other packs have no Hindi headline yet.
