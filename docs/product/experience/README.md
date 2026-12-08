# Experience layer (started 8 Dec 2026)

Status: draft. Founder approved approach 1 on 8 Dec 2026: one prototype file for coach and parent; the phone shows only product; persona, stage and tours live in a panel beside it.

## Read this before building any screen
1. `coach-parent-prototype-v5.html` — the product as each person sees it at each stage. **Inside the phone is product. The side panel is review tooling: never build it.** Open it in a browser and use the panel's Prototype legend.
2. Gap analysis (8 Dec 2026), full text in the founder's Claude Doc "Coach Plus and Parent Plus: gap analysis of prototype, product docs and app". Register below.
3. Design note: `docs/superpowers/specs/2026-12-08-prototype-v5-design.md`.

Authority for UI and UX: this folder outranks prototype v4. Prototype v4 stays the reference for **rules and scenarios** (46 scenarios S-01 to S-46), not for layout, navigation or menu structure. Do not build "New in v3/v4" labels, "Sample:" buttons, compass, requirement-ID chips or "Not built yet" pills.

## Coverage
The prototype panel lists every v4 requirement (78 plus 15 CP- items) and every v4 screen (94) with where it lives in v5 and an Open button. Turn on ‘Show requirement IDs under each screen’ for traceability while building.

## Structure (defaults for founder decisions F-1 to F-4, reversible)
- Coach tabs: Today, Schedule, Speak (centre), Children, Money (owner, only once a fee is set). More opens from the profile button: Grow, Teaching, Parents (messages), Team, Account.
- Assistant: today's classes and attendance only.
- Parent tabs: Home, Updates, Schedule, Family. Aurora's plans, streak, hours ring and Explore tiles are out for the pilot.
- Coach lifecycle states decide what Today promotes: Setting up, First weeks, Running, Growing. Never shown as a label.
- One welcome screen; the eye icon in the password field; one primary action per screen.

## Gap register (summary)
| ID | Gap | Layer | Sev |
|---|---|---|---|
| G-01 | Build prompt makes prototype v4 the UI/UX reference, so demo scaffolding is built | Docs | S1 |
| G-02 | Release labels and "Not built yet" pills shown to users | Prototype, App | S1 |
| G-03 | Aurora parent prototype conflicts with v4 (streak, hours ring, phone OTP, Explore tiles) | Prototype, Docs | S1 |
| G-04 | Parent receive path never prototyped | All | S1 |
| G-05 | No navigation map; 28-row menu grouped by release | All | S2 |
| G-06 | No stage or persona surfacing rules | Prototype, Docs | S2 |
| G-07 | Day 1 and empty states not designed | Prototype | S2 |
| G-08 | Today stacks 10+ cards | Prototype, App | S2 |
| G-09 | Assistant has no app design; personas not reflected | Prototype, Docs | S2 |
| G-10 | No screen specs | Docs | S2 |
| G-11 | No design system | Docs, App | S2 |
| G-12 | QA parity rewards copying screens | Docs | S2 |
| G-13 | Post form 10+ fields; Speak hidden | Prototype, App | S2 |
| G-14 | Class rows carry four full-width buttons | App | S3 |
| G-15 | Date and time stacked; no duration presets | Prototype, App | S3 |
| G-16 | Show password as a full-width button | Prototype, App | S3 |
| G-17 | Sideways chip rows | Prototype, App | S3 |
| G-18 | Attendance uses 4 buttons per child | Prototype, App | S3 |
| G-19 | Inline red confirm notes | Prototype, App | S3 |
| G-20 | Developer copy and version footer visible | App | S3 |
| G-21 | Four prototypes, stale README pointers | Docs | S3 |
| G-22 | Three overlapping requirement ID systems | Docs | S3 |
| G-23 | Metric tiles show "No data" | App | S4 |
| G-24 | Display font on controls; letter avatars as icons | App | S4 |
| G-25 | Coach/Parent space switch on parent screens | App | S3 |

## Still to write here (next session)
navigation map, surfacing rules for all CP- features, design system, one spec per screen, parent experience spec, copy deck, task-based acceptance tests; then update `coach-build/PROMPT-FOR-CLAUDE-CODE.md` and `CLAUDE.md` to point here.
