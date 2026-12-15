-- CANDIDATE, NOT APPLIED. Coach Plus V4+ requirement 5.08 (P158, lane sched, 15 Dec 2026): one summary query for the operational overview.
-- Replaces the raw paged reads in src/space/mount/service.ts overviewLoaderFor (five tables, 1000 rows a page, 10,000-row cap, attendance
-- fetched 100 sessions at a time) with ONE call that returns the shapes the overview engine already takes:
--   history (past, not cancelled classes), attendance ({date, present, marked} per class, late counts as present, aggregated in the database),
--   enrolments ({starts_on, ends_on}), fees ({due_on, paid}, voided left out), parentConnections ({connected_at}, active links).
-- Additive only: one new function public.coach_overview_summary(p_academy uuid, p_tz text, p_now timestamptz). SECURITY INVOKER, so the caller's
-- row level security still decides what is read (the owner of the academy only); a caller who does not own the academy gets empty lists, never an error
-- that reveals whether the academy exists. No table, column, grant on a table or data is changed; no child name or contact is returned (ids, dates and counts only).
-- Depends on 202611110001 (class_sessions, attendance, enrolments), 202611120003 (attendance_revision), 202611140006 (fee_invoice_balances),
-- 202611160012 (parent_coach_links). Validated on PGlite only (tests/v4plus/overview-summary-db.test.ts).
-- Rollback: drop function public.coach_overview_summary(uuid, text, timestamptz). No data is touched.
begin;

create function public.coach_overview_summary(p_academy uuid, p_tz text default 'Asia/Kolkata', p_now timestamptz default now())
returns jsonb language sql stable security invoker set search_path = '' as $$
  with tz as (select case when p_tz in (select name from pg_catalog.pg_timezone_names) then p_tz else 'Asia/Kolkata' end as z),
  past as (
    select s.id, s.batch_id, s.starts_at, s.ends_at, s.room, s.status, s.attendance_revision
    from public.class_sessions s
    where s.academy_id = p_academy and s.starts_at <= p_now and s.status <> 'cancelled'
  ),
  marks as (
    select a.session_id, count(*)::int as marked, (count(*) filter (where a.status in ('present', 'late')))::int as present
    from public.attendance a join past p on p.id = a.session_id
    where a.academy_id = p_academy
    group by a.session_id
  )
  select jsonb_build_object(
    'history', coalesce((select jsonb_agg(to_jsonb(p) order by p.starts_at, p.id) from past p), '[]'::jsonb),
    'attendance', coalesce((select jsonb_agg(jsonb_build_object('date', to_char(p.starts_at at time zone (select z from tz), 'YYYY-MM-DD'), 'present', m.present, 'marked', m.marked)
                                             order by p.starts_at, p.id)
                            from marks m join past p on p.id = m.session_id), '[]'::jsonb),
    'enrolments', coalesce((select jsonb_agg(jsonb_build_object('starts_on', e.starts_on, 'ends_on', e.ends_on) order by e.starts_on, e.id)
                            from public.enrolments e where e.academy_id = p_academy), '[]'::jsonb),
    'fees', coalesce((select jsonb_agg(jsonb_build_object('due_on', f.due_on, 'paid', f.balance_paise <= 0) order by f.due_on, f.id)
                      from public.fee_invoice_balances f where f.academy_id = p_academy and f.voided_at is null), '[]'::jsonb),
    'parentConnections', coalesce((select jsonb_agg(jsonb_build_object('connected_at', l.linked_at) order by l.linked_at, l.id)
                                   from public.parent_coach_links l where l.academy_id = p_academy and l.active), '[]'::jsonb));
$$;
revoke all on function public.coach_overview_summary(uuid, text, timestamptz) from public, anon;
grant execute on function public.coach_overview_summary(uuid, text, timestamptz) to authenticated;

commit;
