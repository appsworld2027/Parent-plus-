> **Archived 30 Nov 2026.** Replaced or historical; kept as a record, do not treat as current. Original location: `docs/superpowers/plans/2026-11-29-slice-a-wiring.md`. Start from [START-HERE.md](../../../../../START-HERE.md).

# Slice A wiring plan (quick start into Today, safety card into attendance)

**Goal:** wire the already-built QuickStart and ClassSafetyCard into the app. **Spec:** docs/product/quick-start-safety-card/ACCEPTANCE.md. No database change.

Tasks (each test first, shown failing, then passing):
1. `src/quickstart/wire.ts`: `buildQuickStartDeps(academy, timezone, svc, today)` maps Deps to roster/classes services (batch fee '', child with batch enrolment, class today start/end in academy timezone). Test: tests/quick-start-wiring.test.ts.
2. `src/quickstart/QuickStartGate.tsx`: loads the roster, shows the form only when shouldOfferQuickStart; hides after finish; load failure shows nothing (QS-02). Component test.
3. App.tsx: gate above Today cards; onReady -> setClassLaunch({session}) + navigate('Schedule').
4. ClassesScreen attendance view: ClassSafetyCard with `students` roster.
5. e2e/quick-start.spec.ts, e2e/class-safety.spec.ts; SCENARIOS.csv, workbook, FOUNDER_TEST_SCRIPT row, checkpoint.
Review focus: retry creates nothing twice (stable ids); a failed notes load never reads as "no notes"; nobody pre-marked.
