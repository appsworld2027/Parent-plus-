# Checkpoint: experience reset and prototype v5 (8 Dec 2026)

Product: Parent Plus / Coach Plus · Feature: experience layer (G-01..G-25) · Stage: prototype v5 built, docs started · Agent: Maya (AI PM) · Repo/branch: `docs/prototype-v5-gap-analysis`, parent `MM/development` @ 5f5b74fa, destination `MM/development` · Checkpoint status: Synced to GitHub when the PR merges.

1. **Objective.** Fix the source of the app's complexity: prototype first, then experience docs, then app, flow by flow.
2. **Approved decisions.** Founder chose approach 1 (one file for coach and parent, product-only phone, panel for persona, stage and tours) on 8 Dec 2026 in chat. Defaults taken, reversible, awaiting founder confirmation: F-1 Speak in the centre, F-2 parent receive path only, F-3 prototype then docs then app, F-4 one welcome screen.
3. **Done, with evidence.** Gap analysis (Claude Doc, 11 sections, 25 gaps). Prototype v5 `docs/product/experience/coach-parent-prototype-v5.html`, published as a private artifact. Headless Chrome: 72 tour and scenario steps (15 coach, 11 parent, 46 scenarios) with 0 page errors; 23 of 23 flow checks passed (attendance nobody pre-marked, splitter happy path, same first name, nickname, comparison guard, transcription failure, UPI confirm once, claim and confirm, parent paid, weak password, eye icon, promise language, assistant no tabs, no demo labels in the phone); random-click test 0 errors.
4. **State.** Files: `docs/product/experience/README.md`, `coach-parent-prototype-v5.html`, `docs/superpowers/specs/2026-12-08-prototype-v5-design.md`. No app code changed.
5. **Quality.** NOT RUN: `npm run check` (docs-only change), real-device check, founder walk-through, independent review. Mobbin references unavailable (plan does not include the MCP), so patterns are judgement, not cited precedent.
6. **Constraints.** Child content in-app only; fictional data; no paid service; prototype v4 stays the rules and scenarios reference.
7. **Open decisions (founder).** F-1 to F-4 confirm or change.
8. **Resources.** Token figures not measured. One session.
9. **Next action.** Write navigation map, surfacing rules, design system, screen specs (Today, Speak, Attendance, Schedule first), parent experience spec, task-based acceptance tests; update the build prompt and CLAUDE.md to point to `docs/product/experience/`.
10. **Memory.** None.

Branch register: `docs/prototype-v5-gap-analysis` | parent MM/development | start 5f5b74fa | purpose prototype v5 + experience README + checkpoint | status IN PROGRESS until merged.
