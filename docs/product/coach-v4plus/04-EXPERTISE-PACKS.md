# Coach Plus V4+ — Expertise packs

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
| general | Warm, gold | One-minute warm-up | Explore and practise | Steady progress | no | P0 (fallback) |
Football's concept colour "green" and chess's "navy" map to the nearest V4 accent (mint, sky) so all themes stay inside the V4 palette (P9).

## 5. Content authoring rule
Activities are written in plain words for a home tutor, describe what the coach does, and never promise outcomes ("will improve confidence") — they say what to look for ("look for: confident lines"). No copyrighted characters, brands, songs or book text (e.g. no character drawing of a known cartoon; phonics uses generic words, not a branded scheme's scripts; Jolly Phonics may be stored as a specialisation label only).
