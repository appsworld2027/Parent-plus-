-- CANDIDATE (V8 lane L8, S-44, D-K5-ALERT part 1: server only). Additive only. PROVISIONAL decision (5 Dec 2026): an urgent
-- safeguarding case alerts the academy owner as an in-app owner notice (there is no coach push yet). The notice holds no child
-- content: only the case id, a reference and the kind; the summary stays in support_cases (owner-only RLS).
-- open_support_case keeps answering a plain uuid (locked oracle S-44 T14/T15); open_support_case_v2 answers jsonb for the client.
-- ROLLBACK: drop function public.open_support_case_v2(uuid,text,text,text), public.mark_owner_notice_read(uuid),
--   public.alert_case_owner(uuid), coach_private.support_case_reference(uuid); drop table public.owner_notices.
create table if not exists public.owner_notices (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  owner_id uuid not null references auth.users(id),
  case_id uuid not null references public.support_cases(id),
  kind text not null check (kind in ('urgent_case')),
  reference text not null check (reference ~ '^SC-[0-9A-F]{6}$'),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create unique index if not exists owner_notices_one_per_case on public.owner_notices(case_id, kind);
create index if not exists owner_notices_owner_idx on public.owner_notices(owner_id, read_at, created_at);
alter table public.owner_notices enable row level security;
revoke all on public.owner_notices from public, anon, authenticated;
grant select on public.owner_notices to authenticated;
drop policy if exists owner_notices_read on public.owner_notices;
create policy owner_notices_read on public.owner_notices for select to authenticated
  using (owner_id = auth.uid() and coach_private.owns_academy(academy_id));

create or replace function coach_private.support_case_reference(case_id uuid) returns text language sql immutable set search_path = '' as $$
  select 'SC-' || upper(left(replace(case_id::text, '-', ''), 6));
$$;
revoke all on function coach_private.support_case_reference(uuid) from public, anon, authenticated;

-- Records the owner notice for one urgent, open case of an academy the caller owns. Fail closed: anything else raises.
-- Idempotent: a repeat ("Send alert again") keeps the one notice and answers 'sent' again.
create or replace function public.alert_case_owner(target_case uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare f record; ref text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select k.id, k.academy_id, k.urgency, k.status, a.owner_id into f
    from public.support_cases k join public.academies a on a.id = k.academy_id
    where k.id = target_case and coach_private.owns_academy(k.academy_id) for update of k;
  if f.id is null or f.owner_id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if f.urgency <> 'urgent' or f.status <> 'open' then raise exception 'Only an urgent open case alerts the owner' using errcode = '22023'; end if;
  ref := coach_private.support_case_reference(f.id);
  insert into public.owner_notices(academy_id, owner_id, case_id, kind, reference)
    values (f.academy_id, f.owner_id, f.id, 'urgent_case', ref) on conflict (case_id, kind) do nothing;
  if not exists (select 1 from public.owner_notices where case_id = f.id and kind = 'urgent_case') then
    raise exception 'Alert not recorded' using errcode = 'P0001';
  end if;
  return jsonb_build_object('id', f.id, 'reference', ref, 'alert', 'sent');
end $$;

create or replace function public.mark_owner_notice_read(target_notice uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, read_at into n from public.owner_notices
    where id = target_notice and owner_id = auth.uid() and coach_private.owns_academy(academy_id) for update;
  if n.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if n.read_at is not null then return false; end if;
  update public.owner_notices set read_at = now() where id = n.id;
  return true;
end $$;

-- Opens a case (same checks as open_support_case) and, for an urgent case, alerts the owner in the same call.
-- If the alert cannot be written the case is kept and the answer says alert 'failed' (the app then says "Call them now").
create or replace function public.open_support_case_v2(target_academy uuid, category_in text, urgency_in text, summary_in text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare new_id uuid; ref text;
begin
  new_id := public.open_support_case(target_academy, category_in, urgency_in, summary_in);
  ref := coach_private.support_case_reference(new_id);
  if urgency_in <> 'urgent' then return jsonb_build_object('id', new_id, 'reference', ref); end if;
  begin
    return public.alert_case_owner(new_id);
  exception when others then
    return jsonb_build_object('id', new_id, 'reference', ref, 'alert', 'failed');
  end;
end $$;

revoke all on function public.alert_case_owner(uuid), public.mark_owner_notice_read(uuid), public.open_support_case_v2(uuid,text,text,text) from public, anon;
grant execute on function public.alert_case_owner(uuid), public.mark_owner_notice_read(uuid), public.open_support_case_v2(uuid,text,text,text) to authenticated;
