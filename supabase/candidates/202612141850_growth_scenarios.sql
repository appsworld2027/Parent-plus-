-- Coach Plus V4+ W4 (14 Dec 2026; requirement 7.08, lane L6): saved growth scenarios, owner-only. Stores only the coach's
-- own scenario numbers (no child, roster or contact data). Limits mirror src/possibilities/simulator.ts SIM_LIMITS and
-- ARCHITECTURE section 17.2 (20 saved per coach) and 17.3 (index user_id, created_at desc). Additive only. APPLIED on parentplus-dev
-- 14 Dec 2026 as 20261214061720 (P125; docs/engineering/DATABASE_CHANGES.md "V4+ batch 1"). This file stays the source of record.
-- ROLLBACK: drop table public.growth_scenarios; drop function public.growth_scenarios_limit().
create table if not exists public.growth_scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  batches int not null check (batches between 1 and 20),
  students_per_batch int not null check (students_per_batch between 1 and 40),
  fee_per_month int not null check (fee_per_month between 0 and 50000),
  compare_fees int[] not null default '{}' check (cardinality(compare_fees) <= 3 and coalesce(array_ndims(compare_fees), 1) = 1 and coalesce(array_lower(compare_fees, 1), 1) = 1 and array_position(compare_fees, null) is null and 0 <= all(compare_fees) and 50000 >= all(compare_fees)),
  weekly_minutes_per_batch int not null default 0 check (weekly_minutes_per_batch between 0 and 10080),
  created_at timestamptz not null default now()
);
create index if not exists growth_scenarios_user_created on public.growth_scenarios (user_id, created_at desc);
alter table public.growth_scenarios enable row level security;
revoke all on public.growth_scenarios from public, anon, authenticated;
grant select, insert, delete on public.growth_scenarios to authenticated;
drop policy if exists growth_scenarios_owner on public.growth_scenarios;
create policy growth_scenarios_owner on public.growth_scenarios for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- At most 20 saved scenarios per coach. Runs as the inserting user (no SECURITY DEFINER), so RLS limits the count to own rows.
create or replace function public.growth_scenarios_limit() returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('growth_scenarios:' || new.user_id::text));
  if (select count(*) from public.growth_scenarios where user_id = new.user_id) >= 20 then
    raise exception 'scenario limit' using errcode = 'P0001', hint = 'A coach can keep up to 20 scenarios.';
  end if;
  return new;
end $$;
drop trigger if exists growth_scenarios_limit on public.growth_scenarios;
create trigger growth_scenarios_limit before insert on public.growth_scenarios for each row execute function public.growth_scenarios_limit();
