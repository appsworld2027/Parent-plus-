# G10 Coach restyle Implementation Plan (option B)
**Goal:** Coach screens use the Coach Plus pastel accents; Parent files stay byte-identical on `prototypeColors`.
**Spec:** docs/product/coach-plus-restyle/ACCEPTANCE.md (RS-1..RS-5). **Stack:** Expo RN, vitest, Playwright.
## Global constraints
Accents: sun #F2D58A, rose #F1B9C7, mint #AEDFC8, grape #CDBBEB, tangerine #F5C6A2, sky/blue #B2D4F0. Same keys as prototypeColors. No edits to .github/workflows, .ai-org, CODEOWNERS, e2e/acceptance.
## Review focus
Shared (coach+parent) files must stay on prototypeColors; text on every accent >= 4.5:1; no layout change.
## Tasks
1. Test first: tests/component/coach-palette.test.tsx (values, keys, contrast AA, Parent/shared files never import coachColors) + tests/component/useTheme.test.tsx. Run: fail.
2. Add src/ui/coachTheme.ts: `coachColors`, `ThemeProvider`, `useTheme()` (default prototypeColors). Run: pass.
3. Batches (each: sed import `prototypeColors as c` -> `coachColors as c`, run tsc + tests): (a) today/*, (b) classes/*, (c) roster, checkins, followups, holidays, (d) fees, reports, support, account, settings, (e) onboarding, quickstart, provider, coachpage, observations, photos, safety, class-media, classshare, teachingpath, trials, visitors, messages/CoachThread, parent/ParentConnectionApprovals, auth/AccountSettings, App.tsx.
4. Update VIS-01/02/04 coach expectations; VIS-03 unchanged. Run Playwright.
5. Docs: PROTOTYPE_TRACE, SCENARIOS.csv, workbook, founder test row, checkpoint. Independent review by fresh agent.
