-- CANDIDATE (FB16 S4c, D8, A5 #4, CP-A5): a coach's changes to academy data wait for the academy owner, who confirms with one tap; with no answer they
-- auto-approve after 24 hours. The 24 hours are evaluated LAZILY and BY TIME (no scheduled job, no clock setting): coach_private.change_status is a pure
-- function of (status, created_at, exempt, at) and every reader passes now(); settlement writes the result into the base rows on the next touch.
-- Class-access re-check (P232): at confirm and at 24-hour auto-approval the proposer must STILL hold the coach grant, an active academy link and the class (or the child's/guardian's class); otherwise the change is withdrawn, never applied.
-- Additive only. Apply after 202611270022, 202612051510, 202612161010, 202612161020 and 202612051500 (batches.capacity). Never applied by the build lane.
-- Updates are kept as a patch (the coach sees them overlaid, the base changes only on approval or after 24 h); a NEW class applies at once so the coach is never
-- blocked and is archived if the owner rejects (S4-D16). Guardian phone is exempt from auto-approval (S4-D13). A change whose item the owner edited meanwhile is
-- superseded, never applied over the owner's edit (base_hash). Standing rule: every definer function requires a signed-in, verified, non-anonymous caller.
-- ROLLBACK: drop trigger academy_staff_withdraw_changes on public.academy_staff; drop functions coach_private.withdraw_on_revoke, fb16_proposer_active, public.propose_change, decide_change, settle_my_changes, list_pending_changes and coach_private.change_status, fb16_patch_ok,
-- fb16_current, fb16_hash, fb16_coach_may, fb16_proposer_may, apply_change, settle_pending; drop table public.pending_changes. No existing table is changed.

create or replace function coach_private.change_status(s text, created timestamptz, exempt boolean, at timestamptz) returns text language sql immutable set search_path = '' as $$
  select case when s = 'pending' and not exempt and at >= created + interval '24 hours' then 'approved' else s end;
$$;

create or replace function coach_private.fb16_patch_ok(entity text, action text, p jsonb) returns boolean language plpgsql immutable set search_path = '' as $$
declare k text; n text;
begin
  if p is null or jsonb_typeof(p) <> 'object' or p = '{}'::jsonb then return false; end if;
  if entity = 'batch' and action in ('update','create') then
    for k in select jsonb_object_keys(p) loop if k not in ('name','room','capacity') then return false; end if; end loop;
    if action = 'create' and not p ? 'name' then return false; end if;
    if p ? 'name' and (jsonb_typeof(p->'name') <> 'string' or length(btrim(p->>'name')) not between 1 and 100) then return false; end if;
    if p ? 'room' and (jsonb_typeof(p->'room') <> 'string' or length(p->>'room') > 100) then return false; end if;
    if p ? 'capacity' then
      n := p->>'capacity';
      if jsonb_typeof(p->'capacity') <> 'number' or n !~ '^[0-9]{1,3}$' or n::int not between 1 and 500 then return false; end if;
    end if;
    return true;
  elsif entity = 'student' and action = 'update' then
    for k in select jsonb_object_keys(p) loop if k not in ('name','age_years') then return false; end if; end loop;
    if p ? 'name' and (jsonb_typeof(p->'name') <> 'string' or length(btrim(p->>'name')) not between 1 and 100) then return false; end if;
    if p ? 'age_years' then
      n := p->>'age_years';
      if jsonb_typeof(p->'age_years') <> 'number' or n !~ '^[0-9]{1,3}$' or n::int not between 0 and 120 then return false; end if;
    end if;
    return true;
  elsif entity = 'guardian_phone' and action = 'update' then
    return (select count(*) from jsonb_object_keys(p)) = 1 and p ? 'phone' and jsonb_typeof(p->'phone') = 'string' and length(p->>'phone') between 5 and 30;
  end if;
  return false;
end $$;

create or replace function coach_private.fb16_current(entity text, eid uuid, academy uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select case entity
    when 'batch' then (select jsonb_build_object('name', b.name, 'room', b.room, 'capacity', b.capacity) from public.batches b where b.id = eid and b.academy_id = academy and b.archived_at is null)
    when 'student' then (select jsonb_build_object('name', s.name, 'age_years', s.age_years) from public.students s where s.id = eid and s.academy_id = academy and s.archived_at is null)
    when 'guardian_phone' then (select jsonb_build_object('phone', c.phone) from public.student_contacts c where c.id = eid and c.academy_id = academy)
  end;
$$;
create or replace function coach_private.fb16_hash(cur jsonb, p jsonb) returns text language sql immutable set search_path = '' as $$
  select md5(coalesce((select jsonb_object_agg(k, v order by k)::text from jsonb_each(cur) e(k, v) where p ? k), ''));
$$;

-- May THIS user (an active coach of the academy) change this item? Needs an active coach grant AND an active academy link AND access to the class: classes they are
-- assigned to, the children and guardian phones of those classes. Used at propose time (caller) and again at confirm / auto-approve time (proposer), fail closed.
create or replace function coach_private.fb16_proposer_may(academy uuid, who uuid, entity text, eid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_staff g where g.academy_id = academy and g.user_id = who and g.role = 'coach' and g.revoked_at is null
    and exists (select 1 from public.academy_links l where l.academy_id = academy and l.coach_user_id = who and l.status = 'active') and (
      (entity = 'batch' and eid is null)
      or (entity = 'batch' and eid = any (g.batch_ids))
      or (entity = 'student' and exists (select 1 from public.enrolments e where e.academy_id = academy and e.student_id = eid and e.batch_id = any (g.batch_ids) and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date)))
      or (entity = 'guardian_phone' and exists (select 1 from public.student_contacts c join public.enrolments e on e.student_id = c.student_id and e.academy_id = c.academy_id
            where c.id = eid and c.academy_id = academy and e.batch_id = any (g.batch_ids) and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date)))));
$$;
create or replace function coach_private.fb16_coach_may(academy uuid, entity text, eid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coach_private.fb16_proposer_may(academy, auth.uid(), entity, eid);
$$;

create table if not exists public.pending_changes (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  entity text not null check (entity in ('batch','student','guardian_phone')),
  entity_id uuid,
  action text not null check (action in ('update','create')),
  proposer_id uuid not null references auth.users(id),
  patch jsonb not null check (coach_private.fb16_patch_ok(entity, action, patch)),
  base_hash text,
  exempt boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected','superseded','withdrawn')),
  result_id uuid,
  auto boolean not null default false,
  created_at timestamptz not null default now(),
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  check ((action = 'update' and entity_id is not null) or (action = 'create' and entity_id is null))
);
create unique index if not exists pending_changes_one_open on public.pending_changes(academy_id, entity, entity_id, proposer_id) where status = 'pending' and entity_id is not null;
create index if not exists pending_changes_academy_idx on public.pending_changes(academy_id, status, created_at);
alter table public.pending_changes enable row level security;
revoke all on public.pending_changes from public, anon, authenticated;
-- No policies and no grants: only the functions below read or write it.

-- A change is applied only while its proposer still holds an active coach grant, an active academy link and access to that class or child (QA #604; class-access re-check, P232). Revoking the grant also withdraws their open updates at once.
create or replace function coach_private.fb16_proposer_active(academy uuid, who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.academy_staff g where g.academy_id = academy and g.user_id = who and g.role = 'coach' and g.revoked_at is null);
$$;
create or replace function coach_private.withdraw_on_revoke() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role = 'coach' and new.revoked_at is not null then
    update public.pending_changes set status = 'withdrawn', decided_at = now() where academy_id = new.academy_id and proposer_id = new.user_id and status = 'pending' and action = 'update';
  end if;
  return new;
end $$;
revoke all on function coach_private.fb16_proposer_active(uuid, uuid), coach_private.withdraw_on_revoke() from public, anon, authenticated;
drop trigger if exists academy_staff_withdraw_changes on public.academy_staff;
create trigger academy_staff_withdraw_changes after update of revoked_at on public.academy_staff for each row execute function coach_private.withdraw_on_revoke();

create or replace function coach_private.apply_change(c public.pending_changes) returns boolean language plpgsql security definer set search_path = '' as $$
declare cur jsonb := coach_private.fb16_current(c.entity, c.entity_id, c.academy_id);
begin
  if cur is null or coach_private.fb16_hash(cur, c.patch) is distinct from c.base_hash then return false; end if;
  if c.entity = 'batch' then
    update public.batches set name = case when c.patch ? 'name' then btrim(c.patch->>'name') else name end, room = case when c.patch ? 'room' then c.patch->>'room' else room end,
      capacity = case when c.patch ? 'capacity' then (c.patch->>'capacity')::int else capacity end where id = c.entity_id and academy_id = c.academy_id;
  elsif c.entity = 'student' then
    update public.students set name = case when c.patch ? 'name' then btrim(c.patch->>'name') else name end, age_years = case when c.patch ? 'age_years' then (c.patch->>'age_years')::smallint else age_years end
      where id = c.entity_id and academy_id = c.academy_id;
  else
    update public.student_contacts set phone = c.patch->>'phone' where id = c.entity_id and academy_id = c.academy_id;
  end if;
  return true;
end $$;

-- Settlement: applies every change that is due BY TIME at `at`. Not granted to any client role; the public wrappers pass now().
create or replace function coach_private.settle_pending(target_academy uuid, at timestamptz) returns integer language plpgsql security definer set search_path = '' as $$
declare c public.pending_changes; n integer := 0;
begin
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 161030)) then return 0; end if; -- another caller is settling
  for c in select * from public.pending_changes p where p.academy_id = target_academy and p.status = 'pending'
      and coach_private.change_status(p.status, p.created_at, p.exempt, at) = 'approved' order by p.created_at for update loop
    if c.action = 'update' and not coach_private.fb16_proposer_may(c.academy_id, c.proposer_id, c.entity, c.entity_id) then
      update public.pending_changes set status = 'withdrawn', auto = true, decided_at = at where id = c.id;
    elsif c.action = 'create' or coach_private.apply_change(c) then
      update public.pending_changes set status = 'approved', auto = true, decided_at = at where id = c.id; n := n + 1;
    else
      update public.pending_changes set status = 'superseded', auto = true, decided_at = at where id = c.id;
    end if;
  end loop;
  return n;
end $$;
revoke all on function coach_private.change_status(text, timestamptz, boolean, timestamptz), coach_private.fb16_patch_ok(text, text, jsonb), coach_private.fb16_current(text, uuid, uuid),
  coach_private.fb16_hash(jsonb, jsonb), coach_private.fb16_coach_may(uuid, text, uuid), coach_private.fb16_proposer_may(uuid, uuid, text, uuid), coach_private.apply_change(public.pending_changes), coach_private.settle_pending(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.propose_change(target_academy uuid, entity_in text, entity_id_in uuid, action_in text, patch_in jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare cur jsonb; new_id uuid := gen_random_uuid(); nb uuid; h text;
begin
  perform coach_private.fb16_require();
  if not coach_private.fb16_coach_may(target_academy, entity_in, entity_id_in) then raise exception 'Not available' using errcode = '42501'; end if;
  if not coach_private.fb16_patch_ok(entity_in, action_in, patch_in) then raise exception 'Invalid change' using errcode = '22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 161031));
  if (select count(*) from public.pending_changes p where p.academy_id = target_academy and p.proposer_id = auth.uid() and p.status = 'pending') >= 200 then raise exception 'Too many open changes' using errcode = '22023'; end if;
  if action_in = 'create' then
    if (select coalesce(pg_catalog.cardinality(g.batch_ids), 0) from public.academy_staff g where g.academy_id = target_academy and g.user_id = auth.uid() and g.role = 'coach' and g.revoked_at is null) >= 50 then raise exception 'Too many classes' using errcode = '22023'; end if;
    insert into public.batches(academy_id, name, room, capacity) values (target_academy, btrim(patch_in->>'name'), coalesce(patch_in->>'room', ''), (patch_in->>'capacity')::int) returning id into nb;
    update public.academy_staff set batch_ids = pg_catalog.array_append(batch_ids, nb) where academy_id = target_academy and user_id = auth.uid() and role = 'coach' and revoked_at is null;
    insert into public.pending_changes(id, academy_id, entity, entity_id, action, proposer_id, patch, result_id) values (new_id, target_academy, 'batch', null, 'create', auth.uid(), patch_in, nb);
    return new_id;
  end if;
  cur := coach_private.fb16_current(entity_in, entity_id_in, target_academy);
  if cur is null then raise exception 'Not available' using errcode = '42501'; end if;
  h := coach_private.fb16_hash(cur, patch_in);
  update public.pending_changes set status = 'withdrawn', decided_at = now() where academy_id = target_academy and entity = entity_in and entity_id = entity_id_in and proposer_id = auth.uid() and status = 'pending';
  insert into public.pending_changes(id, academy_id, entity, entity_id, action, proposer_id, patch, base_hash, exempt) values (new_id, target_academy, entity_in, entity_id_in, 'update', auth.uid(), patch_in, h, entity_in = 'guardian_phone');
  return new_id;
end $$;

create or replace function public.decide_change(target_change uuid, approve boolean) returns text language plpgsql security definer set search_path = '' as $$
declare c public.pending_changes;
begin
  perform coach_private.fb16_require();
  select * into c from public.pending_changes p where p.id = target_change and coach_private.owns_academy(p.academy_id) and p.proposer_id <> auth.uid() for update;
  if c.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if c.status <> 'pending' then raise exception 'Change is no longer open' using errcode = '22023'; end if;
  -- Already due by time: it settles as the 24-hour rule says; the owner's late tap never rejects it (QA #604). Raising would roll the settlement back, so answer with the outcome.
  if coach_private.change_status(c.status, c.created_at, c.exempt, now()) = 'approved' then
    perform coach_private.settle_pending(c.academy_id, now());
    return (select p.status from public.pending_changes p where p.id = c.id);
  end if;
  if approve and c.action = 'update' and not coach_private.fb16_proposer_may(c.academy_id, c.proposer_id, c.entity, c.entity_id) then
    update public.pending_changes set status = 'withdrawn', decided_by = auth.uid(), decided_at = now() where id = c.id; return 'withdrawn';
  end if;
  if approve then
    if c.action = 'create' or coach_private.apply_change(c) then
      update public.pending_changes set status = 'approved', decided_by = auth.uid(), decided_at = now() where id = c.id; return 'approved';
    end if;
    update public.pending_changes set status = 'superseded', decided_by = auth.uid(), decided_at = now() where id = c.id; return 'superseded';
  end if;
  if c.action = 'create' then
    update public.batches set archived_at = now() where id = c.result_id and academy_id = c.academy_id;
    update public.academy_staff set batch_ids = pg_catalog.array_remove(batch_ids, c.result_id) where academy_id = c.academy_id and user_id = c.proposer_id and revoked_at is null;
  end if;
  update public.pending_changes set status = 'rejected', decided_by = auth.uid(), decided_at = now() where id = c.id;
  return 'rejected';
end $$;

-- VOLATILE: the client calls these as POST RPCs. A settlement failure never fails the read (-1 / empty settle); writes stay fail-closed.
create or replace function public.settle_my_changes(target_academy uuid) returns integer language plpgsql volatile security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  if not (coach_private.owns_academy(target_academy) or exists (select 1 from public.academy_staff g where g.academy_id = target_academy and g.user_id = auth.uid() and g.revoked_at is null and g.role in ('coach','admin'))) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  begin return coach_private.settle_pending(target_academy, now()); exception when others then return -1; end;
end $$;

create or replace function public.list_pending_changes(target_academy uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare is_owner boolean;
begin
  perform coach_private.fb16_require();
  is_owner := coach_private.owns_academy(target_academy);
  if not (is_owner or exists (select 1 from public.academy_staff g where g.academy_id = target_academy and g.user_id = auth.uid() and g.revoked_at is null and g.role = 'coach')) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  begin perform coach_private.settle_pending(target_academy, now()); exception when others then null; end;
  return coalesce((select pg_catalog.jsonb_agg(r order by r->>'created_at' desc) from (
    select pg_catalog.jsonb_build_object('id', p.id, 'entity', p.entity, 'entity_id', p.entity_id, 'action', p.action, 'patch', p.patch,
      'status', coach_private.change_status(p.status, p.created_at, p.exempt, now()), 'created_at', p.created_at, 'due_at', case when p.exempt then null else p.created_at + interval '24 hours' end,
      'exempt', p.exempt, 'mine', p.proposer_id = auth.uid(), 'proposer_name', (select pr.display_name from public.profiles pr where pr.id = p.proposer_id)) r
    from public.pending_changes p where p.academy_id = target_academy and (is_owner or p.proposer_id = auth.uid())
      and (p.status = 'pending' or p.decided_at > now() - interval '7 days') order by p.created_at desc limit 100) q), '[]'::jsonb);
end $$;

do $$ declare f text; begin
  foreach f in array array['propose_change(uuid,text,uuid,text,jsonb)','decide_change(uuid,boolean)','settle_my_changes(uuid)','list_pending_changes(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
