# Track F checkpoint: V3 top bar and Today tiles (1 Dec 2026)
- Branch `ai/coach-v3-topbar-today-tiles`. First parent: `origin/ai/coach-v3-nav-today` @ 8a71eaf (PR #85 open then). Controller then reported #85 merged (e222af4); merged `origin/MM/development` into the branch (clean). **Current parent / destination: `MM/development`.** No PR opened (instruction).
- Purpose: V3 top bar (back, Coach Plus + academy · role, bell with count opening Today, menu), Today stat tiles with Definition views, Next class hero.
- Built test first: tests/today-tiles.test.ts (red: module missing), component tests, e2e/coach-v3-topbar-today.spec.ts (red against old App.tsx: 8 failed, 1 passed (empty case); green after). Back button is labelled "Go back" and academy name is its own text node so locked acceptance tests (exact "Back", exact academy name) keep passing..
- Data: no database change. Fees = existing fee_invoice_balances month read; Children updated = existing Needs-you data; Next class = existing class_sessions and batches reads. Attendance % is "Not available" (follow-up: summary RPC or marks read). Compass button of V3 is a prototype map, not built.
- Decisions: K2/K3 wording untouched; role fixed at Owner (K4) so Fees-hidden is unit-tested only; bell count = children needing feedback + students with overdue fees.
- Skills used: test-driven-development, verification-before-completion.
