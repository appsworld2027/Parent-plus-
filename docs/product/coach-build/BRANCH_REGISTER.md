# Branch and lane register (V4 build)

Owner: orchestrator session `PP-V4 · orchestrator`. Updated 4 Dec 2026. Parent of every lane branch: `MM/development`. Max five active AI branches combined and at most five sessions visible. Each lane branch merges `MM/development` into itself at the start of each task and before its PR (never force-push). Integrator merges one PR at a time. Never delete a branch or close a PR without founder written authorisation.

## Roadmap at a glance
| Order | Phase | Lane | Depends on | Gate |
|---|---|---|---|---|
| 0 | V0 audit | L0 | none | G0 |
| 1 | V1 privacy, shell, v4 look, remove WhatsApp child hand-offs | L1 shell | G0 | G1 |
| 1b | Contracts: update delivery record, held update, notification payload (typed, in `src/contracts/`) | L0 | G0, merged first | none (merged with G1) |
| 2 | V2 voice | L2 voice | G1 + contracts | G2 |
| 2 | V5 money | L5 money | G1 | G5 |
| 2 | V6 growth | L6 growth | G1 | G6 |
| 3 | V3 families, parent receive path | L3 families | G2 (delivery) | G3 |
| 4 | V4 class day, daily loop | L4 class day | G1, G3 contract | G4 |
| 4 | V7 progress, tutor extras | L7 progress | G1, G2 | G7 |
| 5 | V8 hardening, release candidate | L8 hardening | G1 to G7 | G8 |

## Session plan (named; max five open)
Wave A after G1: `PP-V4 · orchestrator`, `PP-V4 · L2 voice`, `PP-V4 · L5 money`, `PP-V4 · L6 growth`, plus `PP-V4 · QA reviewer` (fresh context, started per gate, archived after). Wave B after G2: L3 families replaces L2 voice session. Wave C after G3: L4 class day and L7 progress replace finished lanes. A session is archived only after its work is committed, pushed and its handover verified on the remote.

## File ownership (two lanes never own the same file)
| Lane | Owns | Migration range (additive, `2026120_` prefix) |
|---|---|---|
| L0 orchestrator | `docs/product/**`, `testing/v4/REGISTER.csv`, `src/contracts/**`, `vitest`/`playwright` configs, `package.json`, CLAUDE.md | 0900-0999 |
| L1 shell | `src/ui/**`, `src/today/**`, `src/classshare/**`, `src/messages/**` (WhatsApp parts), `src/checkins/**` (WhatsApp parts), `src/quickstart/**`, `src/auth/**`, `src/onboarding/**`, theme tokens, navigation | 1000-1099 |
| L2 voice | `src/voice/**` (new), `src/observations/**`, `supabase/functions/transcribe/**`, `testing/v4/eval/**` | 1100-1199 |
| L3 families | `src/parent/**`, `src/roster/**` (family parts), `supabase/functions/notify-batch/**`, push delivery | 1200-1299 |
| L4 class day | `src/classes/**`, `src/followups/**`, `src/holidays/**`, `src/safety/**`, `src/messages/**` after L1 merged | 1300-1399 |
| L5 money | `src/fees/**`, UPI link module | 1400-1499 |
| L6 growth | `src/trials/**`, `src/visitors/**`, `src/coachpage/**`, `src/provider/**`, `src/staff/**` | 1500-1599 |
| L7 progress | `src/teachingpath/**`, `src/learning/**`, `src/reports/**`, `src/class-media/**`, `src/photos/**` | 1600-1699 |
| L8 hardening | `src/support/**`, `src/privacy/**`, `src/account/**`, `src/diagnostics.ts`, audit and export | 1700-1799 |
Shared files (navigation, theme, types, `supabase/migrations` numbering, test configs, `src/today/needsYou.ts` and `todayTiles.ts`) have one owner at a time: lanes request additions through L1 (UI) or L0 (contracts, configs). Lanes add tile or queue entries through the registry interface L1 exposes, not by editing the shared file.
Tests: each lane owns only its own files under `testing/v4/{unit,db,e2e}/<lane>/`. `e2e/acceptance/**` is never touched.

## Branch register
| Branch | Lane | Parent | Start SHA | Session | PR | Status |
|---|---|---|---|---|---|---|
| ai/v4-v1-shell | L1 shell | MM/development | 73c222c | Active \| PP \| V4 orchestrator L1 shell \| 04Dec | pending | IN PROGRESS (purpose: V1 gate G1; destination MM/development by PR) |
| ai/v4-v0-audit | L0 | MM/development | 3673597 | PP-V4 · orchestrator | pending | IN PROGRESS |
| claude/sharp-hopper-nlzzzs | other | MM/development | unverified | unknown | #173 | IN PROGRESS (not ours; counts toward limit) |
| qa/hosted-journey-assertion-repair-20261204 | QA | MM/development | unverified | other tool | #156 | IN PROGRESS (counts) |
| qa/coach-keyboard-contract-20261203 | QA | MM/development | unverified | other tool | #137 | IN PROGRESS (counts) |
| ai/coach-w1-recorder | L2 voice | MM/development | n/a | PP \| Coach \| wave-0 foundations \| 04Dec | #174 | IN PROGRESS (other session owns; do not duplicate) |
| ai/coach-w1-voice-draft | L2 voice | MM/development | n/a | same | #175 | IN PROGRESS |
| ai/coach-w1-voice-db | L2 voice | MM/development | n/a | same | #176 | IN PROGRESS |
| ai/coach-w0-whatsapp-gate, ai/coach-w0-hygiene, ai/coach-w0-content-free-push, docs/v4-roadmap-20261204 | W0 | MM/development | n/a | n/a | #171 #170 #169 #172 | MERGED |
Active count: 7 of 5 (limit exceeded by open PRs #173, #156, #137, #174, #175, #176 plus this docs branch). Rule: no new lane branch until the count is at or below 4; this docs branch merges first to free its slot. Lane branches L1 to L8 are created when their phase starts (name `ai/v4-<lane>-<task>`), recorded here with SHA.

## Coordination note (4 Dec 2026)
Session `PP | Coach | wave-0 foundations | 04Dec` already runs W1 (voice: recorder, voice-draft function, voice DB, parent receive path). Lane L2 voice and the minimum parent receive path belong to it; the V4 orchestrator does not start them. V4 orchestrator takes V1 shell (after slots free), the V0 audit, gates, and the register. Before any task, check open PRs and branches to avoid duplicate work.

## Update 5 Dec 2026
Governance session unblocked V1 after merging #173 #174 #175 #176 #178 #137 #179. Voice (src/voice, src/observations, voice DB and function) belongs to session `Active | PP | Coach | W1 finish: voice feedback | 05Dec`; L1 does not touch it. Pack R-G2 allows fee reminders to one family, trial replies and invite links on WhatsApp; Q1/Q2 provisional defaults keep those 1:1 and progress-free.
