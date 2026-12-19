# Q21 Lane C (Parent app) run log — 6 Dec 2026

- Agent: Claude Code Q21 (helper of Q18 orchestrator)
- Branch: `qa/q18-lane-c`; immediate parent `ccr-864109a0-wy4gpp` @ `3b24000a`; starting SHA `3b24000a`; destination: PR/merge into `ccr-864109a0-wy4gpp` by Q18, then MM/development.
- Purpose: Lane C hands-on QA of the Parent app (397 lane-C rows in LANE_ROWS.csv) on target `605aba0f8dd605a63aef99edbc566c8ca751b9f1`.
- Preview: https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app (dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa, READY, verified by Q18). Backend parentplus-dev.
- Browser: Playwright headless Chromium (/usr/bin/google-chrome --no-sandbox).
- Started 03:34 UTC.
- Finished about 10:20 UTC. Scripts in `scripts/` (01–16). The results generator is `scripts/build_results.py`.

## Screens reviewed (390x844 and 1280x800)
- Parent sign-up and sign-in (/parent).
- Family setup and the child details sheet.
- Parent Home: attendance card, today's class signals, coach feedback with reactions, unseen-update banner, Messages thread (block, report, unblock), family metrics, to-dos.
- Week, Together and Explore (Connect your coach, Class media choices).
- The My family setup sheet (sign out, disconnect).
- The moment, reminder and family plan sheets.
- Coach side, used only to drive the journey: Today, Students, the Profile parent section (invite, approve, reject), Classes, Attendance, feedback share, Messages.

## Timings (preview, single samples)
- Sign-up to the family form: about 1.5 s.
- Create family: about 1.9 s.
- Add child: about 1.4 s.
- Parent Home load after sign-in: about 2–3 s.
- No request was slower than 5 s, except a forced failure.

## Console and network failures
- Only expected failures appeared: 401/403 from refused isolation probes, the 503s forced in `10-load-failure`, and the 403 "Not available" when signalling for an ended class (QA-DEF-2102).
- No uncaught exception and no token, note or child name appeared in the console (diag-*.json).

## Permission notes
- Supabase connector: read-only `pg_get_functiondef` queries on parentplus-dev only. There was no write and no service-role key, so the direct database row checks (X-007, X-011, X-015) are NOT RUN.
- A `pkill` that matched chrome was refused by the sandbox classifier; TaskStop was used instead.
- The test-account password lives only in the env var `Q21_TEST_PASSWORD`. An earlier interim commit (a7ca087e) contained the fictional dev password in `scripts/common.mjs`. It is removed from HEAD, and history is not rewritten (no force-push). The accounts are fictional and on parentplus-dev only.

## Isolation summary
- Parent A probed parent B's surfaces and the reverse: round 1 had 42 attempts and round 2 had 44 (`isolation-api*.json`).
- A second academy's coach made 15 attempts (`isolation-coach2.json`). There were UI probes too: direct URLs, a tampered journey, rewritten requests, the coach address, and back/reload after sign-out (`isolation-ui.json`).
- **No cross-family leak.** Every read returned [] or own rows only. Writes were refused 403/401. remove-reaction and withdraw-signal are no-ops scoped to auth.uid().

## Leftover fictional data (parentplus-dev; no app delete exists)
- Accounts: qa-q21-q21r1-{coach,coach2,parentA,parentB}@example.test, plus the early qa-q21-r0603-parentA and qa-q21-r0603b-parentA.
- Academies "Q21 Fictional Academy q21r1" and "Q21 Second Academy". Batch "Q21 Clay q21r1". Students Mira Test and Kabir Test, with two classes on 6 Dec, attendance, observations and shared handoffs.
- Families "Q21 parentA family" and "Q21 parentB family", with children Mira Test, Kabir Test, probe-named children on B and a 100-character name.
- Moments (including probe text), the to-do "Q21 pack clay apron", the plan "Q21 museum visit", reactions, and messages (including `<script>` probe text).
- Message report PP-07EAFB49. A's coach link is active; B's link is disconnected and one rejected request remains.
