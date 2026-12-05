# G9 own holidays Implementation Plan
> For agentic workers: superpowers:executing-plans. Spec: docs/product/pilot-polish/ACCEPTANCE.md.
**Goal:** coach-owned holiday dates that the repeat planner skips. **Architecture:** table `academy_holidays` + two SECURITY DEFINER functions (owner check, caps), pure rules/service in `src/holidays/rules.ts`, a Support-screen card, and a `loadHolidays` prop on RepeatClassesCard. **Tech:** Expo RN, Supabase, vitest, pglite.
## Global Constraints
No direct table writes; additive SQL; fictional data; no edits to .github/workflows, .ai-org, CODEOWNERS, e2e/acceptance.
## Review Focus
Impossible dates (2026-02-30), duplicate date race, name with emoji/long, planner when holiday load fails, holiday on a weekly date inside the horizon.
### Task 1: rules and service (tests/holidays.test.ts first)
- Produces: `checkHoliday(date,name): string|null`, `sortHolidays(rows)`, `addHoliday(c,academy,{date,name})`, `removeHoliday(c,id)`, `loadHolidayDates(client,academy): Promise<string[]>`.
### Task 2: SQL 077 + disposable-DB test (tests/holidays-candidate.test.ts)
- `add_academy_holiday(target_academy uuid, on_in date, name_in text) returns uuid`; `remove_academy_holiday(target_holiday uuid) returns boolean`; unique (academy_id,on_date); cap 100.
### Task 3: HolidaysCard + component test; wire on Support screen
### Task 4: RepeatClassesCard `loadHolidays` prop passes `holidayDates`; failure note
### Task 5: docs: SCENARIOS, workbook, founder row, trace note, checkpoint
