# Coach Plus V4+ — Engineering architecture

Status: AI-drafted 13 Dec 2026 (engineering lead role), not separately approved. Product source: [../../product/coach-v4plus/01-PRD.md](../../product/coach-v4plus/01-PRD.md). Build tasks: [BUILD-PLAN.md](BUILD-PLAN.md).

## 1. The simplest mental model
```
Coach saves first batch
   │
   ▼
Data we already have ── profile, batches, class sessions, holidays (Supabase, RLS)
   │
   ▼
Persona engine ──► picks an Expertise Pack (typed content: words, themes, plans, activities)
   │
   ▼
Pure engines (no network, no clock) ── schedule insights · glance · planner · try-this · roadmap · FAQ · simulator
   │
   ▼
Services (Supabase read/write, fail closed) ── persona, plans, saved items, page, FAQ
   │
   ▼
Screens (React Native + web) ── Today hero and feed · Teaching studio · Insights · Identity studio · Public page
```
Why this shape: the expensive part of "intelligence" is content quality, not computation. Keeping content in packs and logic in pure functions makes every recommendation testable, explainable, free to run and identical on web and phone.

## 2. Layers and rules
| Layer | Folder | May import | Must not | Tested by |
|---|---|---|---|---|
| Content | `src/curriculum/packs/*.ts` | `src/curriculum/types.ts` only | IO, React, dates | pack guard tests |
| Engines | `src/curriculum`, `src/persona`, `src/insights`, `src/teaching`, `src/possibilities`, `src/faq`, `src/identity/*.ts` | content, other engines, `src/classes/model.ts` types and pure helpers | `supabase`, `Date.now()`, `Math.random()`, React | unit tests (vitest) |
| Services | `*/service.ts` in each module | engines, `src/auth/client.ts` pattern, `RpcLike`/read client types | business rules beyond mapping | unit tests with `tests/support/fakeSupabase.ts`; PGlite DB tests |
| UI | `*.tsx` in each module, `src/experience/` | engines, services, `src/ui` | rules (call engines instead) | component tests (`tests/component/**`), Playwright |
Determinism: every engine takes `now: Date` and `timezone: string` (academy zone, default `Asia/Kolkata`). Daily rotation uses a stable hash (`fnv1a(coachId + date)`), never randomness.

## 3. Module map (new folders; disjoint from V4 lane ownership)
| Folder | Purpose | Key exports |
|---|---|---|
| `src/curriculum/` | Pack types, registry, classifier, guards | `ExpertisePack`, `getPack(code)`, `classifyExpertise(text)`, `packGuardErrors(pack)` |
| `src/curriculum/packs/` | One file per pack | `drawing`, `phonetics`, `gymnastics`, `general` (P0), 9 more (P4) |
| `src/persona/` | Persona derivation, preferences, service | `derivePersona(input)`, `applyOverrides`, `loadPersona`, `savePersona` |
| `src/insights/` | Schedule observations, glance | `scheduleObservations(input)`, `coachingGlance(input)` |
| `src/teaching/` | Next class, planner, Try This, roadmap | `nextSession`, `buildPlan`, `pickTryThis`, `buildRoadmap` |
| `src/possibilities/` | Opportunities, simulator | `freeWindows`, `opportunities`, `simulate` |
| `src/faq/` | Intent matcher, answers | `matchIntent(question)`, `answer(intent, publicPage)` |
| `src/identity/` | Theme, copy, avatars, assets, QR | `themeFor(persona)`, `heroCopy`, `<Avatar/>`, `cardSvg`, `qrMatrix` |
| `src/experience/` | Today feed composition and V4+ cards | `composeFeed(state)`, `<PersonalHero/>`, `<DiscoveryFeed/>` |
| `src/space/` | Feature flag and studio screens routing | `personalisedSpaceEnabled()`, studio screens |
Shared files touched (one owner at a time, recorded in BRANCH_REGISTER): `App.tsx` (studio routes), `src/today/TodayTop.tsx` (mount point behind the flag), `src/coachpage/*` (P2 extension), `src/teachingpath/*` (P1 roadmap approve bridge).

## 4. Feature flag `personalisedSpace`
- Source order: env `EXPO_PUBLIC_PERSONALISED_SPACE` (`on`/`off`) → per-coach `coach_persona.prefs.space` → default `off` until G+1, then `on` for coaches whose first batch is created after the switch (D-V4P-02).
- Flag off: no V4+ component mounts, no V4+ query runs. This keeps `e2e/acceptance/**` and V4 Playwright identical.
- V4+ Playwright specs live in `testing/v4plus/e2e/` and set the flag on.

## 5. Data model (additive; migrations `20261213_18xx`; lane L9)
| Table / function | Columns (key) | Access |
|---|---|---|
| `coach_persona` | `user_id pk`, `academy_id`, `expertise text[]`, `specialisations text[]`, `coach_type`, `display_name`, `avatar jsonb` (style, prop), `theme_key`, `language`, `prefs jsonb`, `overrides jsonb`, timestamps | RLS: owner select/insert/update own row; no anon |
| `coach_saved_items` | `id`, `user_id`, `kind` (activity, plan, scenario, opportunity, card), `ref`, `state` (saved, tried, useful, not_relevant, dismissed), `until date`, `payload jsonb` | owner only |
| `session_plans` | `id`, `academy_id`, `session_id` (nullable), `batch_id`, `pack`, `template_id`, `plan jsonb`, `status` (draft, approved), `approved_at`, `author` | owner and staff of the academy for their batches (reuse `loadStaffBatches` helper rules) |
| `coach_faq` | `user_id`, `intent`, `answer`, `updated_at` | owner write; anon only via `public_coach_page_v2` |
| `coach_pages` (+ columns) | `theme_key`, `avatar jsonb`, `programmes jsonb`, `show_batches uuid[]`, `seats_note`, `teaching_mode`, `experience`, `philosophy` | existing RLS; anon via function |
| `public_coach_page_v2(token)` | SECURITY DEFINER, `search_path ''`; returns whitelisted page fields + batch day/time strings for `show_batches` + FAQ answers; nothing else | anon execute |
No child, enrolment count or contact column is reachable through any anon function (DB test asserts the exact returned key set).

## 6. Key algorithms
- **Classifier**: lower-case, strip diacritics, tokenise; score = keyword hits weighted (exact 3, synonym 2, specialisation 3); highest score wins; tie → pack order; zero → `general`.
- **Weekly pattern**: from upcoming 28 days of `class_sessions` (status ≠ cancelled), group by batch × weekday × local start time; a pattern counts if it occurs ≥ 2 times; typical week = patterns.
- **Monthly variation**: project patterns across the next 3 calendar months by counting weekday occurrences per month.
- **Back-to-back**: sort a day's sessions; gap = next.start − prev.end; < 10 min → observation.
- **Glance**: weekly sessions = patterns; weekly hours = Σ durations; monthly average = round(weekly × 52 / 12); annual hours = weekly hours × 52.
- **Planner**: choose template by (pack, age band, level, equipment, roadmap week, not used in last 3 plans); allocate minutes by stage weight with largest-remainder rounding so totals equal the duration.
- **Try This**: eligible = pack activities fitting minutes and safety gate, minus dismissed and last-14-days; index = hash(coach + date) mod eligible.length.
- **FAQ**: normalise text → token set; intent score = Σ keyword weights (+ fuzzy edit-distance-1 match for words ≥ 5 letters); threshold; answer from template with field slots; empty slot → missing-info reply.
- **QR**: ISO 18004 byte mode via the MIT `qrcode-generator` package (free); render modules as SVG rects; round-trip test with a decoder (`jsqr`, MIT, dev dependency).

## 7. Asset generation (P2)
SVG templates (React Native SVG on device, string SVG for export) → PNG through an off-screen canvas on web; PDF through `pdf-lib` (MIT) embedding the PNG pages. Native share uses the existing outbound helpers; when sharing a file is not supported, offer "Download" and "Copy link". No server rendering (D-V4P-08).

## 8. Privacy and safety controls (16.09, 16.12)
Guards in `src/curriculum/guards.ts` and `src/identity/guards.ts`: banned sales words, fabrication phrases, `looksLikeContact`, child-name check (reuse from `src/coachpage/page.ts`). Every outbound V4+ string (share messages, page, assets) passes them in tests. Push stays content-free. Analytics events: `{ event, coach_id, pack, card }` only.

## 9. Performance budget
Engines run in < 50 ms for 20 batches × 28 days; Today feed composition < 300 ms total including service reads cached per session; packs lazy-loaded by code (one pack ≈ 20–40 KB).

## 10. Failure behaviour
| Failure | Behaviour |
|---|---|
| Persona row missing or unreadable | Derive in memory; Today still renders; save retried on next change |
| Sessions unavailable (offline) | Hero and Try This render from persona; schedule cards show "Your schedule will appear when you are back online" |
| Pack unknown | `general` pack |
| Plan save fails | Keep the draft on the device (existing local drafts pattern), "Saved on this phone. We will try again." |
| Public page function error | Public page shows "This page is not available right now" (never a partial page) |

## 11. Architecture style: modular monolith in one repository
Founder architecture notes (13 Dec, "Personalised product and modular architecture" and "32 logical modules") are adopted with one adjustment: no folder reshuffle of working V4 code. Decisions:
| Question | Decision |
|---|---|
| Repositories | One repository (modular monorepo). No new repos. |
| Backend | Supabase (Postgres + RLS + SECURITY DEFINER functions + Edge Functions) as the modular monolith; no microservices |
| Module boundary | Each new module folder has an `index.ts` public interface. Other modules import only `src/<module>/index.ts` (or `types.ts`). Enforced by `tests/v4plus/module-boundaries.test.ts` (free, replaces Nx). |
| Internal module structure | `types.ts` (contracts), pure rule files (domain), `content/` or `packs/` where knowledge lives, `service.ts` (repository/adapter to Supabase), `*.tsx` UI, `index.ts`. Small modules skip what they do not need. |
| Business rules | Never inside React hooks or components. Hooks (`useX`) only load data and hold UI state. |
| Communication | Direct typed function calls inside the app; events as in-app notifications (section 13); database functions across app boundaries (Coach app, Parent app, public page). |
| Existing V4 folders | Stay where they are; the module map (MODULE-MAP.md) assigns each to a logical module. Moves happen only when a wave already edits that code. |
Per-module contracts (scope, data, typed interfaces, consumers, tests, events, RPCs, pipelines, lifecycle × card matrix): [MODULE-CONTRACTS.md](MODULE-CONTRACTS.md); how an AI agent takes one module: [AI-BUILD-LOOP.md](AI-BUILD-LOOP.md).

## 12. Dynamic Experience Engine (`src/experience/`)
```
Coach profile ─┐
Classes, sessions, holidays ─┼─► Context Builder ─► Decision engine ─► Composer ─► Today (card registry renders)
Usage, saved, dismissed ─┘        (CoachContext)     eligibility        order,
Operational queue (NeedsYou) ─────────────────────►  relevance          theme,
                                                     priority           sections
                                                     frequency
```
- **CoachContext** (`types.ts`): `profession` (pack codes), `coachModel` (independent, owner, employed), `lifecycle` (new: no class taught yet; active: has taught, under 8 weeks since the first class taught; established: 8+ weeks (56 days) since the first class taught (rule in `src/experience/context.ts`); returning: no use for 14+ days), `now`, `timezone`, `nextSession`, `teaching` (age band, level, duration if known), `behaviour` (opened, saved, dismissed with dates), `preferences` (avatar, theme, language), `operational` (counts from NeedsYou), and `provenance` per field: `declared` (coach said), `observed` (usage), `inferred` (derived). Inferred values are never shown as facts and never driven by gender (no "female → pink" rule; avatar style does not change theme or content).
- **Card registry**: every card is a registered capability with a standard contract. The server never sends executable UI; the composer returns card data, the app renders only registered types.
```ts
type ExperienceCard = { id: string; type: CardType; version: number; priority: number; title: string;
  description?: string; artworkKey?: string; action?: ApprovedAction; contextRef?: string; expiresAt?: string };
type CardDefinition = { type: CardType; version: number; eligible(ctx: CoachContext): boolean;
  relevance(ctx: CoachContext): number; frequency: { cooldownDays: number; maxPerDay: number }; build(ctx: CoachContext): ExperienceCard | null };
```
  `ApprovedAction` is a closed union (`open:plan`, `open:tryThis`, `open:roadmap`, `open:page`, `open:insights`, `open:possibilities`, `open:studio`), so a card can only navigate to known screens.
- **Decision engine**: score = base priority + relevance (0–100) − cooldown penalty; operational items always rank above discovery (P11); a card errors → it is skipped and logged, the rest render (independent failure).
- **Composer**: returns `{ theme, hero, sections: ExperienceCard[] }`; deterministic for the same context. Adding a new card = one definition file + tests + one registry line; Today itself does not change.

## 13. Theme engine: five layers (`src/identity/theme/`)
| Layer | Source | Coach can change |
|---|---|---|
| 1 V4 foundation | `src/ui/prototypeTheme.ts` (navy, slate, type, spacing) | no |
| 2 Discipline theme | theme registry keyed by pack (`accent`, mood words) | yes (pick another) |
| 3 Persona artwork | avatar library + pack props | yes |
| 4 Contextual content | pack copy, banners, activity art | no (rotates) |
| 5 Coach preferences | persona overrides (avatar, accent, language) | yes, with reset |
`CoachThemeProvider` (React context) exposes resolved tokens to Today, studios, page preview and asset templates. Curated, pre-made artwork only; no image generation at runtime.

## 14. Pipelines and events
| Pipeline | Stages | Failure rule |
|---|---|---|
| A First meaningful value | batch saved (existing flow) → `BatchCreated` in-app event → build context → resolve theme → prepare plan, Try This, insights, page draft → compose Today | batch save never waits for or fails because of enrichment; each stage degrades alone |
| B Coaching identity | profile + approved page fields → validate (guards) → page draft, card, group icon, brochure, QR → coach approves → publish/export | idempotent: one `coach_pages` row per coach (unique key); regenerate replaces, never duplicates; asset carries `source_version` so stale assets are detected |
| Session preparation | context → eligible templates/activities → plan → approve | plan approval is a version; re-approval adds a version |
| Monthly roadmap | profession → age/level → curriculum version → sessions → plans | an approved roadmap keeps its curriculum version until the coach accepts an update |
| Schedule intelligence | sessions → weekly pattern → observations | pure; recomputed on change |
| Parent enquiry | question → intent → approved fields → answer or "not provided" | never generates text |
Events are an in-app typed bus (`src/experience/events.ts`: `BatchCreated`, `SessionTaught`, `PagePublished`, `PersonaChanged`) used to invalidate cached context; durable product events go to analytics (16.11). No new event infrastructure or service.

## 15. Intelligence levels
L1 deterministic (calculations, conflicts, next class) and L2 curated content are built now; L3 contextual ranking (decision engine with behaviour) in P1–P3; L4 generative AI is not used (no budget, D-V4P-05). Every L4-shaped need has an L1–L3 fallback that works offline.

## 16. Curriculum Engine (`src/curriculum/`)
The founder's example module. Inputs: discipline, age band, level, duration, frequency (all optional except discipline). Outputs: curriculum (versioned), learning objectives, skill progression, recommended sequence (roadmap), observation vocabulary, programme description, `missing: ['ageBand', ...]` naming what would refine it. Consumers: planner, roadmap, Try This, feedback chips, page programmes, brochure, Parent Plus "what my child could learn". Improving a pack improves every consumer; coach-approved assignments keep their `curriculumVersion` until the coach accepts the update.

## Technical appendix
- **Pure function** — what: output depends only on inputs. Why: same answer every time, so tests prove behaviour. PM model: a recipe card, not a cook's mood. Example: `coachingGlance(sessions)` always says 468 h for the 3-batch fixture.
- **SECURITY DEFINER whitelist function** — what: a database function that runs with owner rights but returns only listed fields. Why: lets a guest read a page without opening the tables. PM model: a shop counter; customers never enter the store room.
- **Feature flag** — what: a switch that decides whether new code shows. Why: ship continuously without disturbing what works. PM model: a curtain that stays closed until the stage is ready.
