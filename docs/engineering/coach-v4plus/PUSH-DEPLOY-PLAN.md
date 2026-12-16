# 15.07 scheduled coach reminders: deploy plan (parentplus-dev only)

Status: **NOT applied, NOT deployed, NOT scheduled** (written 16 Dec 2026, lane `v4plus/lane-push-sync`). Executed by the integrator (P187) under C2/C8, never by a lane. No secrets appear in this file; none may be added.

## What exists
| Piece | Where | State |
|---|---|---|
| Opt-in table, ledger, 5 functions, cron block | `supabase/candidates/202612160400_coach_reminder_push.sql` | tested on PGlite, NOT applied |
| Edge Function (web push, `x-reminder-secret`) | `supabase/functions/coach-reminders` (`verify_jwt = false` in `supabase/config.toml`) | NOT deployed |
| Client sync (device toggles to `coach_reminder_prefs_save`) | `src/classes/coachReminderSync.ts`, `RemindersMount.tsx` | built, tested, behind `personalisedSpace` |

Lead time is fixed at 30 minutes in the rule; the RPC takes three booleans only (before class, end of day, holiday). No RPC change is needed, so no new migration.

## Prerequisites
1. `202611280030_web_push.sql` and `202611300077_academy_holidays.sql` already applied on `parentplus-dev` (the candidate reads `push_settings`, `push_subscriptions`, `academy_holidays`). Check the hosted migration list first.
2. `notify-batch` has run at least once so `push_settings` holds `vapid_public` and `vapid_private` (the reminder function fails closed without them). No new keys are created.
3. Project ref is `parentplus-dev` from `config/public-client.json`. Never run against any other project.

## Ordered steps
1. **Checkpoint** in `docs/product/SESSION_STATE.md` (pushed) before any hosted change.
2. **Apply the candidate** to `parentplus-dev` (Supabase MCP `apply_migration`, name `coach_reminder_push`, SQL = the candidate file verbatim). It generates `reminder_cron_secret` inside the database. What schedules the job: the candidate's final `do $$ ... cron.schedule('coach-reminders', '*/5 * * * *', ...)` block, executed once at apply time, and ONLY if the `cron` and `net` schemas already exist (pg_cron and pg_net enabled). If they do not exist at apply time, nothing is scheduled: enable `pg_cron` and `pg_net` in the dashboard (free) and run step 5. The URL is not checked at schedule time; the scheduled job simply sends nothing until step 4 stores the URL (its query joins on the `reminder_function_url` row).
3. **Deploy the function**: `coach-reminders` to `parentplus-dev` (MCP `deploy_edge_function`, or `supabase functions deploy coach-reminders --project-ref <dev ref> --no-verify-jwt`). It uses the platform-injected `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; no extra function secret is needed.
4. **Store the function URL** (activates sending): a service-role SQL insert of the row `name = 'reminder_function_url'`, `value = https://<dev ref>.supabase.co/functions/v1/coach-reminders`. This is not a secret. Ask the founder only if the AI session cannot run service-role SQL on `parentplus-dev`; then request it once via the secure form, never in chat.
5. **Explicit schedule step** (needed only when step 2 ran without the extensions, and safe to repeat): run the candidate's final `do $$ ... $$;` block again as SQL. It unschedules any existing `coach-reminders` job first, so it is idempotent. Verify with the `cron.job` read-back below; no other step creates the job.
6. **Founder inputs needed**: none beyond step 4 if SQL access is unavailable. VAPID keys, the shared secret and the service role key are already inside Supabase; none is typed into the repo or chat.

## Read-back checks (read-only, record in SESSION_STATE)
| Check | Expect |
|---|---|
| `list_migrations` | `coach_reminder_push` present |
| `select proname from pg_proc where proname like 'coach_reminder_%'` | 5 functions |
| `select has_function_privilege('anon','public.coach_reminder_prefs_save(boolean,boolean,boolean)','execute')` | false; `authenticated` true; `coach_reminder_targets` etc. true only for `service_role` |
| `select jobname, schedule, active from cron.job where jobname='coach-reminders'` | one active row, `*/5 * * * *` |
| `list_edge_functions` | `coach-reminders` ACTIVE |
| POST to the function URL without the header | 401/403, no body detail |
| Fictional coach (flag on) toggles a reminder in Settings; `select before_class,end_of_day,holiday from coach_reminder_prefs` as that user | matches the toggles |
| Wait for a fictional class 30 minutes away, coach subscribed in a real browser | one push, text = batch name and time only, no child or family content; a second run inside the window sends nothing (ledger) |
| Function logs (`query_logs`) | no errors; counts only |

The last two rows need a real browser and are **NOT RUN** until the founder preview test (register 15.07 stays Partial until then).

## Rollback (in this order)
1. `select cron.unschedule('coach-reminders');` stops all sends at once (fastest safe stop).
2. Disable the flag path if needed: the client sync is behind `personalisedSpace`; with it off nothing calls the RPC.
3. Delete the function from `parentplus-dev` (or leave it undeployable by removing `reminder_function_url`: `delete from public.push_settings where name in ('reminder_cron_secret','reminder_function_url')`).
4. Drop objects as in the candidate header (`drop function ...; drop table public.coach_reminder_sent, public.coach_reminder_prefs;`). Additive and isolated, so existing push and Today features are unaffected.

## Privacy and safety notes (AGENTS A8, C9)
Push text = batch name plus a time, or a count; never a child, parent or note. `coach_reminder_inputs` returns sessions, batch names, holiday dates and a draft count only. Opt-in is own-row only; rate limit is 12 sends per coach per 24 hours; each reminder key sends once. Residual risk: the function is `verify_jwt = false` and relies on the shared secret header (constant-time compare, secret stored service-role-only); rotate by updating `reminder_cron_secret` and re-running step 5.
