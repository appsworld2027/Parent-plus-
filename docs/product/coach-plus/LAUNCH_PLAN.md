# Coach Plus launch plan (29 Nov 2026, AI-drafted)

> **Superseded 30 Nov 2026:** packages P1-P5 are built (see docs/product/BACKLOG.md and docs/product/checkpoints/). The "Honest state" below is the 29 Nov morning snapshot, kept as history.

## Honest state
Built and independently reviewed on MM/development: quick start + safety card (slice A); teaching path rules + coach card, device-only (B1, B2). Everything else in START_HERE.md build order is NOT built: B3 (database + parent read), C one-minute class + share kit, 5 child card, 6 coach page, 7 trial/waitlist, 8 fee plans/unwell/My Week. Gap-table fixes NOT done: excused status, attendance correction + history, restore batch/student, leave one batch, instructor field, cancel reason, retention rules.
Another session added test packs (docs/product/coach-plus-*/SCENARIOS.csv, TEST_DATA.csv); all rows NOT RUN. No code exists for those slices.

## Work packages (independent; can run as parallel sessions, each ends with review + scenarios + founder row)
| Pkg | Work | Needs |
|---|---|---|
| P1 | B3 teaching path: additive migration, RLS, parent reads approved version only, validated on a disposable DB, then recorded hosted change on parentplus-dev | Postgres test DB (tests/support/supabaseDatabase.ts) |
| P2 | Slice C one-minute class + share kit (reuse spotlight, smart defaults) | none |
| P3 | Items 5 + 7: child card (extend monthly report), trial request + waitlist | P1 pattern for tables |
| P4 | Item 6 coach page (flag off by default, needs checked profile); item 8 fee plans, unwell notice, My Week (check candidates 015-021) | own contracts |
| P5 | Gap-table fixes: excused, correction + history, restores, leave one batch, instructor, cancel reason | candidate migrations |
| P6 | Launch hardening: full browser suite, export:android, SC-04 + RLS re-runs, security review, Vercel preview check | CI |

## Launch gates only the founder can clear (not build work)
1. `/approve` to release MM/development to `main`.
2. Privacy and legal review plus independent security review before ANY real family or child data.
3. Hosted production database/settings decisions (this repo only touches parentplus-dev).
4. Optional: AI provider key and cost; Firebase key for native push; trademark check for "Coach Plus".
A pilot on the Vercel preview with fictional data can start now without these.
