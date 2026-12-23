# Coach side build: how to use this folder (read first)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Audience: a Claude Code session building the Coach side end to end. Load only what the current task needs: this file, then `FEATURE_MAP.md` rows for the feature, then the one wave file you are in. Do not load all waves.

## Files
| File | Use |
|---|---|
| `README.md` | Rules, commands, task protocol (this file) |
| `FEATURE_MAP.md` | One row per Coach and Shared sub-feature: status, code, tests, migrations, gap, wave, task IDs |
| `wave-0-foundations.md` | Privacy gate, content-free push, repo and hosted hygiene |
| `wave-1-voice-feedback.md` | Voice record, draft by child, approve; minimum parent receive path |
| `wave-2-daily-loop.md` | Today, schedule, attendance edge cases, feedback and media, messaging delivery |
| `wave-3-money.md` | Fees, UPI link, disputes, reconciliation |
| `wave-4-business-rules.md` | Trials and seat hold, roster pause, staff, one own academy per coach (joining others allowed), sign-in, profile |
| `wave-5-tutor-extras.md` | Skill checklists, portfolio, home practice, workshops, kit fees, reports |
| `wave-6-hardening.md` | Shared platform items, acceptance and e2e, hosted verification, release readiness |

Related, already in the repo: `PRD.md` (sections 6, 6A, 7), `docs/product/PRD_STATUS_MAP.md`, `docs/product/OPEN_ISSUES.md`, `docs/product/TECH_DEBT.md`, design `docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md`, voice task detail `docs/superpowers/plans/2026-12-04-coach-home-tutor-voice-feedback.md` (PR #161; Tasks 1 to 8 are referenced by number below and are not repeated).

## Scope
All 40 Coach sub-features (C1.1 to C11.3, C10.4, C12.1 to C12.3, C13.1 to C13.3, C14.1, C14.2) plus the Shared items the Coach app depends on (S1.1, S1.2, S2.1, S2.2, S3.1, S3.3, S4.1, S4.2, S5.1, S6.1; S3.2, S5.2, S6.2 are founder-gated, see wave 6). Parent side comes after, except the minimum parent receive path in wave 1.

## Facts about this repo (verified 4 Dec 2026)
- Expo / React Native app, TypeScript. Source in `src/<area>/`. Tests in `tests/*.test.ts` (Vitest, many use PGlite for database tests via `tests/support/supabaseDatabase.ts`), component tests in `tests/component`, browser tests in `e2e/*.spec.ts` (Playwright). `e2e/acceptance/**` is locked: changing it needs written founder authorisation.
- Database migrations in `supabase/migrations` (19 files, 001 to 033, applied history). Newer database work lives as **candidates** in `supabase/candidates/*.sql` and is applied to the dev project only through the owner-SQL route (`npm run prepare:owner-sql`, `prepare:parent-sql`, `prepare:identity-sql`). A candidate in the repo is NOT proof it is on the hosted database. Edge Functions: `supabase/functions/notify-batch`, `supabase/functions/scan-roster`.
- Supabase project `parentplus-dev` (ref zcgcnycnanqkbdlwojln) is dev only: fictional data only. `main` is not touched without founder `/approve`.
- Commands: `npm run typecheck`, `npm test`, `npm run test:component`, `npm run check` (all three), `npm run test:e2e`, `npm run test:services` (local Supabase; may need Docker, confirm it runs before relying on it), `npm run qa:lab`.
- WhatsApp touchpoints today (grep `wa.me|whatsapp`): `src/checkins/CheckinsCard.tsx`, `src/checkins/service.ts`, `src/class-media/service.ts`, `src/classes/MakeupCard.tsx`, `src/classshare/ClassCloseKit.tsx`, `src/classshare/plan.ts`, `src/fees/FeesScreen.tsx`, `src/messages/MessageThread.tsx`, `src/observations/ObservationsScreen.tsx`, `src/observations/ParentModuleReview.tsx`, `src/observations/WhatsAppReview.tsx`, `src/observations/whatsapp.ts`, `src/reports/MonthlyReportCard.tsx`, `src/reports/monthlyReport.ts`, `src/roster/RosterScreen.tsx`, `src/today/CoachAttendanceAlerts.tsx`, `src/trials/TrialRequestsCard.tsx`, `src/ui/menuRows.ts`, `src/visitors/VisitorRequestsCard.tsx`.

## Task protocol (every task, in this order)
1. Branch from `MM/development`: `feat/<wave>-<task-id>-<slug>`. Record in the wave checkpoint: branch, parent, purpose, starting SHA, destination.
2. Confirm every path you will edit with `ls` or `grep`. Paths marked `(new)` are proposals; all others in these files were listed from the repo on 4 Dec 2026 but verify before editing.
3. Write the failing test first (name and assertion given in the task). Run it, see it fail for the right reason.
4. Implement the minimum. Reuse the named existing code; do not add a second path for something that exists.
5. Run `npm run check`. Run the named e2e spec if the task lists one. Fix, do not skip.
6. Commit small (`feat:`, `test:`, `docs:`). Push. Open PR into `MM/development` (never `main`). PR body lists: task ID, sub-features, tests added, tests run and result, NOT RUN items.
7. After merge: re-run `npm run check` on `MM/development`; update the row in `docs/product/PRD_STATUS_MAP.md` with evidence (test file names); tick the task in the wave file.
8. At wave end: fresh reviewer (subagent) reviews the whole wave diff against the wave's acceptance list; write `docs/product/checkpoints/<date>-coach-wave-N.md` using the Anuman checkpoint template; branch register must show every branch MERGED / ALREADY INTEGRATED / BLOCKED.

## Status words (do not inflate)
- Built and tested (dev): the whole sub-feature has automated tests passing on `MM/development`.
- Good to go in prod: only after hosted verification and founder `/approve`. Currently 0.
- A migration is "applied" only when the hosted migration list shows it (read-only check: Supabase `list_migrations`). Applying additive migrations and deploying Edge Functions to `parentplus-dev` is authorised routine work; write a checkpoint immediately before any hosted change.

## Hard rules (from founder)
No release to `main` without `/approve`. No new paid service. Never ask the founder to run commands or install anything. Keys come through the secure route only. No force-push, no deleting branches or closing PRs without authorisation. Fictional data only until lawyer-reviewed consent exists. Child content never leaves the app by WhatsApp (after W0-T1). Ask the founder only for decisions listed under "Founder gates" in each wave file. DEBT-17, DEBT-18 and DEBT-19 (TECH_DEBT.md) are parked by the founder; do not ask about them.
