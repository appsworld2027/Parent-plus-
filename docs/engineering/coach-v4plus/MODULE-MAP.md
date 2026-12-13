# Product capability and module map (Coach Plus + Parent Plus)

Status: AI-drafted 13 Dec 2026 from the founder's 32-module decomposition, reconciled against `MM/development` @ 5f5b74fa by folder review (code not executed for this map). Logical modules, not packages: a module is a boundary with an owner, a public interface and its own tests. "Status" = Built (V4, tested), Partial, New (V4+ wave), Later.
Full contract per module (purpose, data owned, typed interface, consumers, code, tests, requirement IDs, wave): [MODULE-CONTRACTS.md](MODULE-CONTRACTS.md).

## A. Core coaching and operations (9)
| # | Module | Owns | Existing code | Status | Consumers |
|---|---|---|---|---|---|
| 1 | Coach Profile | expertise, preferences, professional info | `src/provider` (profile, verification), `src/persona` (V4+) | Partial → W0 | experience, identity, curriculum |
| 2 | Workspace & Academy | academies, staff, roles | `src/staff`, `src/auth/membership.ts`, `src/onboarding` | Built | all (permissions) |
| 3 | Batch Management | batches, capacity | `src/roster` (batches), `src/onboarding` | Built | scheduling, insights, page |
| 4 | Scheduling | sessions, repeats, cancel, reschedule, holidays | `src/classes`, `src/holidays` | Built | insights, teaching, experience |
| 5 | Student Management | students, enrolments, pauses | `src/roster` | Built | attendance, feedback, parent |
| 6 | Attendance | marks, corrections, history | `src/classes` (attendance), `src/today/attendancePatterns.ts` | Built | insights 5.08, reports |
| 7 | Fees & Payments | plans, invoices, UPI, receipts | `src/fees` | Built | insights 5.08, parent |
| 8 | Trial & Admissions | visitor requests, trials, seats | `src/visitors`, `src/trials` | Built | FAQ/enquiry (M10) |
| 9 | Parent Relationships | invites, claims, held updates | `src/roster` (families), `src/parent` | Built | feedback delivery |

## B. Learning and teaching (6)
| # | Module | Owns | Existing code | Status | Consumers |
|---|---|---|---|---|---|
| 10 | Course & Curriculum Engine | disciplines, packs, objectives, progressions, versions | `src/curriculum` (V4+), `src/teachingpath` (coach's own path) | New W0 | 11, 12, 13, 14, 21, 22, Parent |
| 11 | Session Planning Engine | next-class plans, roadmaps | `src/teaching` (V4+) | New W0–W1 | experience, attendance closure |
| 12 | Activity & Resource Library | activities, saved items | `src/curriculum/packs` (content), `src/teaching/tryThis.ts` | New W1 | experience, planner |
| 13 | Assessment Engine | rubrics per discipline | `src/teachingpath/skills.ts` (skills checklist) | Partial → Later | feedback, progress |
| 14 | Feedback Engine | observations, voice drafts, approvals | `src/voice`, `src/observations`, `src/learning` | Built (chips in W4) | parent |
| 15 | Progress & Development | reports, child card, timeline | `src/reports`, child card, `src/class-media` | Built | parent |

## C. Personalisation and experience (5)
| # | Module | Owns | Existing code | Status |
|---|---|---|---|---|
| 16 | Context Engine | `CoachContext` with provenance | `src/experience/context.ts` (V4+) | New W1 |
| 17 | Theme & Persona Engine | theme layers, avatars | `src/identity/theme`, `src/identity/avatars`, `src/persona` | New W0–W2 |
| 18 | Recommendation Engine | ranking, frequency | `src/experience/decide.ts` | New W1 |
| 19 | Experience Composer | sections, order, card registry | `src/experience/compose.ts`, `registry.ts` | New W1 |
| 20 | Journey Orchestrator | activation pipeline A, onboarding | `src/quickstart`, `src/experience/pipelines.ts` | Partial → W2 |

## D. Identity and growth (5)
| # | Module | Owns | Existing code | Status |
|---|---|---|---|---|
| 21 | Public Profile Engine | page, publish, whitelist | `src/coachpage`, `src/provider/listing.ts` | Built (V4) → extended W3 |
| 22 | Creative & Asset Engine | card, DP, icon, brochure, versions | `src/identity/assets` | New W3 |
| 23 | Sharing Engine | links, QR, share messages | `src/outbound`, `src/identity/qr.ts` | Partial → W3 |
| 24 | Insights Engine | schedule observations, glance, operational | `src/insights` (V4+), `src/today/myWeek.ts` | New W0 |
| 25 | Growth Engine | opportunities, simulator | `src/possibilities` | New W4 |

## E. Parent-facing (3)
| # | Module | Status |
|---|---|---|
| 26 | Discovery & Matching | Later (public directory is out under founder D-03) |
| 27 | Child Development Profile | Later |
| 28 | Parent Engagement | Partial (`src/parent`); home practice in W4 |

## F. Shared platform (4)
| # | Module | Existing code | Status |
|---|---|---|---|
| 29 | Identity & Access | `src/auth`, Supabase RLS | Built |
| 30 | Communication | `src/messages`, push functions, `src/outbound` | Built |
| 31 | Content & Knowledge | `src/faq` (V4+), pack content | New W3 |
| 32 | Product Analytics | `src/diagnostics.ts` (diagnostics only) | New W5 (privacy-safe events) |

## Boundary rules (tested from W0)
1. A V4+ module exposes `index.ts`; other modules import only that file or `types.ts`.
2. Engines import no `supabase`, React or clock.
3. `src/curriculum` imports nothing from other V4+ modules (it is the base).
4. Teaching may read Scheduling types and pure helpers but never writes schedules.
5. Adding a profession = a pack file + artwork keys + tests; a change elsewhere is a design smell to record.
Success measure from the founder note: effort to add the tenth profession vs the first three; tracked in W5 as "files changed outside `src/curriculum/packs` and artwork".
