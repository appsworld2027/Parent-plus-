-- Coach Plus V4+ 15.07 scheduled push (D-V4P-L7-02). Lane: push, number range 202612160400-499. ADDITIVE ONLY. CANDIDATE: NOT APPLIED to any hosted project.
-- Apply (founder, under C2/C8) to parentplus-dev only, after 202611280030_web_push.sql and 202611300077_academy_holidays.sql.
-- What it adds: the coach's server-side opt-in (all off by default), a once-per-key / per-day send ledger, and four service-role-only functions the
-- coach-reminders Edge Function uses. No child data is read or returned: sessions, batch names, holiday dates and a draft COUNT only.
-- ROLLBACK: select cron.unschedule('coach-reminders') (if scheduled); drop function public.coach_reminder_inputs(uuid), public.coach_reminder_release(uuid,text),
--   public.coach_reminder_claim(uuid,text), public.coach_reminder_targets(), public.coach_reminder_prefs_save(boolean,boolean,boolean);
--   drop table public.coach_reminder_sent, public.coach_reminder_prefs; delete from public.push_settings where name in ('reminder_cron_secret','reminder_function_url').
begin;
create table if not exists public.coach_reminder_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  before_class boolean not null default false,
  end_of_day boolean not null default false,
  holiday boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.coach_reminder_prefs enable row level security;
revoke all on public.coach_reminder_prefs from public, anon, authenticated;
grant select on public.coach_reminder_prefs to authenticated;
drop policy if exists coach_reminder_prefs_owner on public.coach_reminder_prefs;
create policy coach_reminder_prefs_owner on public.coach_reminder_prefs for select to authenticated using (user_id = auth.uid());

create table if not exists public.coach_reminder_sent (
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_key text not null check (char_length(reminder_key) between 1 and 80),
  sent_at timestamptz not null default now(),
  primary key (user_id, reminder_key)
);
alter table public.coach_reminder_sent enable row level security;
revoke all on public.coach_reminder_sent from public, anon, authenticated;

-- The only write path for the opt-in: the signed-in coach, own row only.
create or replace function public.coach_reminder_prefs_save(b boolean, e boolean, h boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if b is null or e is null or h is null then raise exception 'Invalid choice' using errcode = '22023'; end if;
  insert into public.coach_reminder_prefs(user_id, before_class, end_of_day, holiday) values (auth.uid(), b, e, h)
  on conflict (user_id) do update set before_class = excluded.before_class, end_of_day = excluded.end_of_day, holiday = excluded.holiday, updated_at = now();
end $$;

-- Service role only. One row per browser subscription of an academy owner who turned at least one reminder on.
create or replace function public.coach_reminder_targets()
returns table(user_id uuid, academy_id uuid, timezone text, before_class boolean, end_of_day boolean, holiday boolean, endpoint text, p256dh text, auth text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, a.id, a.timezone, p.before_class, p.end_of_day, p.holiday, s.endpoint, s.p256dh, s.auth
    from public.coach_reminder_prefs p
    join public.academies a on a.owner_id = p.user_id
    join public.push_subscriptions s on s.user_id = p.user_id
   where p.before_class or p.end_of_day or p.holiday
$$;

-- Service role only. What the rule needs for one academy, within a day either side of now. No student, parent or note data.
create or replace function public.coach_reminder_inputs(target_academy uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'sessions', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'batch_id', c.batch_id, 'starts_at', c.starts_at, 'ends_at', c.ends_at, 'room', c.room, 'status', c.status, 'attendance_revision', c.attendance_revision))
                from (select * from public.class_sessions where academy_id = target_academy and starts_at >= now() - interval '30 hours' and starts_at < now() + interval '30 hours' order by starts_at limit 200) c), '[]'::jsonb),
    'batchNames', coalesce((select jsonb_object_agg(b.id::text, b.name) from (select id, name from public.batches where academy_id = target_academy and archived_at is null limit 1000) b), '{}'::jsonb),
    'holidayDates', coalesce((select jsonb_agg(h.on_date) from public.academy_holidays h where h.academy_id = target_academy and h.on_date between current_date - 2 and current_date + 2), '[]'::jsonb),
    'drafts', (select count(*) from (select 1 from public.observations o where o.academy_id = target_academy and o.status = 'draft' limit 100) d))
$$;

-- Service role only. 'ok' once per (coach, key); 'limited' after 12 sends in 24 hours (rate limit); 'dup' when already sent.
create or replace function public.coach_reminder_claim(target_user uuid, key_in text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if target_user is null or key_in is null or char_length(key_in) not between 1 and 80 then raise exception 'Invalid request' using errcode = '22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_user::text, 160400));
  delete from public.coach_reminder_sent where user_id = target_user and sent_at < now() - interval '7 days';
  if exists (select 1 from public.coach_reminder_sent where user_id = target_user and reminder_key = key_in) then return 'dup'; end if;
  if (select count(*) from public.coach_reminder_sent where user_id = target_user and sent_at > now() - interval '24 hours') >= 12 then return 'limited'; end if;
  insert into public.coach_reminder_sent(user_id, reminder_key) values (target_user, key_in);
  return 'ok';
end $$;
create or replace function public.coach_reminder_release(target_user uuid, key_in text)
returns void language sql security definer set search_path = '' as $$
  delete from public.coach_reminder_sent where user_id = target_user and reminder_key = key_in
$$;

revoke all on function public.coach_reminder_prefs_save(boolean,boolean,boolean), public.coach_reminder_targets(), public.coach_reminder_inputs(uuid), public.coach_reminder_claim(uuid,text), public.coach_reminder_release(uuid,text) from public, anon, authenticated;
grant execute on function public.coach_reminder_prefs_save(boolean,boolean,boolean) to authenticated;
grant execute on function public.coach_reminder_targets(), public.coach_reminder_inputs(uuid), public.coach_reminder_claim(uuid,text), public.coach_reminder_release(uuid,text) to service_role;

-- Schedule: every 5 minutes, only where pg_cron and pg_net exist AND the founder has stored the function URL. No key or token is written here:
-- the shared secret is generated in the database, and the function URL is stored by the founder in public.push_settings (name 'reminder_function_url').
insert into public.push_settings(name, value) values ('reminder_cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (name) do nothing;
do $$ begin
  if to_regnamespace('cron') is not null and to_regnamespace('net') is not null then
    perform cron.unschedule('coach-reminders') where exists (select 1 from cron.job where jobname = 'coach-reminders');
    perform cron.schedule('coach-reminders', '*/5 * * * *', $job$
      select net.http_post(url := u.value, headers := jsonb_build_object('Content-Type', 'application/json', 'x-reminder-secret', s.value), body := '{}'::jsonb)
        from public.push_settings u, public.push_settings s where u.name = 'reminder_function_url' and s.name = 'reminder_cron_secret' $job$);
  end if;
end $$;
notify pgrst, 'reload schema';
commit;
