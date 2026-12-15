-- Coach Plus V4+ W2.6 (14 Dec 2026, lane L3; requirements 11.10 Save to upcoming class, 11.11 Reuse and adapt plans).
-- A coach's saved plan for one class session (draft or approved), versioned on every save. A reused plan records its
-- source and lands as a draft on the target class (D-V4P-L3-01). Owner-only RLS (the coach who saved it); a plan can only
-- be attached to a class session the coach can already see, in the same batch (guard trigger runs as the caller, so the
-- class_sessions RLS decides). Coach-only data: no parent surface reads this table. Additive only. Lane L3 range 1800-1849.
-- NOT APPLIED to parentplus-dev.
-- ROLLBACK: drop function public.save_session_plan(uuid, uuid, text, text, jsonb, uuid); drop table public.session_plans;
--           drop function public.session_plans_guard().
create table if not exists public.session_plans (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  batch_id uuid not null,
  session_id uuid not null,
  pack text not null check (pack in ('drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','general')),
  status text not null check (status in ('draft','approved')),
  version integer not null default 1 check (version >= 1),
  plan jsonb not null check (jsonb_typeof(plan) = 'object' and octet_length(plan::text) <= 16384 and plan->>'pack' = pack),
  source_plan_id uuid references public.session_plans(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (coach_id, session_id)
);
-- Performance note (register 11.10): look up by session, and list a coach's plans per batch.
create index if not exists session_plans_session on public.session_plans (session_id);
create index if not exists session_plans_coach_batch on public.session_plans (coach_id, batch_id);
alter table public.session_plans enable row level security;
revoke all on public.session_plans from public, anon, authenticated;
grant select, insert, update, delete on public.session_plans to authenticated;
drop policy if exists session_plans_owner on public.session_plans;
create policy session_plans_owner on public.session_plans for all to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());

-- Not SECURITY DEFINER on purpose: the lookup runs as the caller, so only a session the coach can see passes.
create or replace function public.session_plans_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.class_sessions s where s.id = new.session_id and s.batch_id = new.batch_id) then
    raise exception 'Choose one of your own classes' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists session_plans_guard on public.session_plans;
create trigger session_plans_guard before insert or update on public.session_plans for each row execute function public.session_plans_guard();

-- Save (or re-save, bumping the version) the plan for one class session. Returns the new version.
create or replace function public.save_session_plan(batch uuid, session uuid, pack text, plan_status text, plan jsonb, source uuid default null)
returns integer language plpgsql security invoker set search_path = '' as $$
declare v integer;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  insert into public.session_plans(coach_id, batch_id, session_id, pack, status, plan, source_plan_id)
    values (auth.uid(), batch, session, pack, plan_status, plan, source)
  on conflict (coach_id, session_id) do update set
    batch_id = excluded.batch_id, pack = excluded.pack, status = excluded.status, plan = excluded.plan,
    source_plan_id = excluded.source_plan_id, version = public.session_plans.version + 1
  returning version into v;
  return v;
end $$;
revoke all on function public.save_session_plan(uuid, uuid, text, text, jsonb, uuid) from public, anon;
grant execute on function public.save_session_plan(uuid, uuid, text, text, jsonb, uuid) to authenticated;
