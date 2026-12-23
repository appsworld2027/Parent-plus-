# Coach Plus V4+ (my personalised coaching space) — start here

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Root branch: `v4plus/development` (parent `MM/development`). Status: P0 in progress (see `docs/product/SESSION_STATE.md`, section "V4+").

| Read | What it gives you |
|---|---|
| [01-PRD.md](01-PRD.md) | Problem, principles, users, scope mapped to the existing build, honesty fixes, metrics |
| [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md) | Branch tree, phases P0–P5, gate evidence |
| [03-MODULE-SPECS.md](03-MODULE-SPECS.md) | All 173 requirements with acceptance criteria and phase |
| [REQUIREMENTS-REGISTER.csv](REQUIREMENTS-REGISTER.csv) | The to-do list: one row per requirement (173) with area, module (1–32), phase, wave, task, status (Done, Partial, To do, Later), code and test paths, acceptance link, performance note. Enforced by `npm run check:v4plus-register` (part of `npm run check`) |
| [04-EXPERTISE-PACKS.md](04-EXPERTISE-PACKS.md) | Pack schema, guards, the twelve packs |
| [05-DECISIONS.md](05-DECISIONS.md) | Provisional and founder decisions |
| [prototype/](prototype/README.md) | High-fidelity clickable prototype (Experience studio V4+): the UI and journey reference for W2 and W3 |
| [sources/](sources/README.md) | The founder's four source documents and three concept boards, verbatim |
| [ACCEPTANCE.md](ACCEPTANCE.md), [SCENARIOS.csv](SCENARIOS.csv) | Contract and scenarios for the wave in progress |
| [FOUNDER-ONLY-TESTS.md](FOUNDER-ONLY-TESTS.md) | The four checks only the founder can do (native Hindi, real push, sport-pack sign-off, phone photo), as plain steps |
| [G1-VISUAL-COMPARISON.md](G1-VISUAL-COMPARISON.md) | G+1 evidence (B4): app screens vs the V4+ prototype at 390/1024/1500 px, every difference with severity |
| [G1-W2-GATE.md](G1-W2-GATE.md) | G+1 gate evidence pack for the founder: criteria with evidence, blockers, and the qualified-coach pack review (B5) checklist |
| [../../engineering/coach-v4plus/ARCHITECTURE.md](../../engineering/coach-v4plus/ARCHITECTURE.md) | Layers, modules, data model, algorithms, flag |
| [../../engineering/coach-v4plus/MODULE-MAP.md](../../engineering/coach-v4plus/MODULE-MAP.md) | 32 logical capability modules mapped to existing code and V4+ waves |
| [../../engineering/coach-v4plus/MODULE-CONTRACTS.md](../../engineering/coach-v4plus/MODULE-CONTRACTS.md) | Per-module contracts (data owned, typed interfaces, consumers, tests), events, RPCs, pipelines, publish-snapshot rule, lifecycle × card matrix (W2/W3 acceptance reference) |
| [../../engineering/coach-v4plus/AI-BUILD-LOOP.md](../../engineering/coach-v4plus/AI-BUILD-LOOP.md) | How an AI agent takes one module assignment (brief template, test-first loop, review, handover) and the reading order of every V4+ document |
| [../../engineering/coach-v4plus/BUILD-PLAN.md](../../engineering/coach-v4plus/BUILD-PLAN.md) | Waves, tasks, owned files, tests, next-session prompt |
Inputs used (13 Dec 2026): founder architecture notes "Personalised product and modular architecture" (Dynamic Experience Engine, card registry, theme layers, pipelines, modular monolith) and "32 logical modules" (Curriculum Engine as an independent capability, modular monorepo); founder's V4+ master list (16 modules, 173 requirements), "personalised coaching experience" design concept (V4 palette, inspiration, connected journeys, lightweight FAQ), three concept boards (Drawing/Phonetics/Gymnastics Today; Coach Raj and Coach Rahul football boards), the V4 prototype and PM pack in this repository.
