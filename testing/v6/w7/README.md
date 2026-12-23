# W7 whole journey: independent tests

Two ways to run the app under test (commit 65be32578e6ab1eb432902054bc39573e9299774 of `v6/integration`):

| | Fixture build | Real local services |
|---|---|---|
| Address | http://127.0.0.1:18090 (V6 on), 18091 (`EXPO_PUBLIC_COACH_V6=off`) | http://127.0.0.1:18092 |
| Data | canned answers from `testing/v6/*Fixture.ts`, `w6-support.ts`, `week-support.ts`, `studentsBackend.ts`, `invitedBackend.ts`, `parent-support.ts` | Postgres 16 with every migration and candidate (191 files, in name order; only `202612050041_voice_retention_schedule` cannot run without pg_net), GoTrue v2.180.0, PostgREST v13.0.7 behind `stack/gate.mjs`. Edge Functions and Storage answer "not set up" |
| Use for | states that need voice, photo or an exact date, comparison with the prototype | journeys, rules in the database, privacy, roles |

`stack/` holds the database bootstrap (`boot.sql`), the gateway, its TLS port and the static server. The hosted database is never contacted.

Run: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 npx playwright test -c testing/v6/w7/playwright.config.ts <name>`
