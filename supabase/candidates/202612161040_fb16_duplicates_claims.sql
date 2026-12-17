-- CANDIDATE (FB16 S4d, A5 #5, D7): (1) duplicate HINTS for the academy owner (never an automatic merge), (2) class_claims = the coach's explicit claim that one of
-- their own classes belongs to an academy they are linked to, shown to the owner as "possibly yours" (name, schedule, venue, seats only), (3) merge_batches with a
-- simple confirmation to both sides. Never matched by name across spaces: an unlinked owner with the same academy name sees nothing.
-- Additive only. Apply after 202611270022, 202612051510, 202612161010, 202612161020 and 202611290034 (batches.instructor). Never applied by the build lane.
-- Merge is non-destructive: the dropped class is archived with merged_into; its sessions, attendance and history stay where they are; students already in the dropped
-- class get an enrolment in the kept class (inside one academy). A merge across spaces copies NO child data: only the coach's class is archived with a pointer, and only
-- after the coach confirms. Time is a parameter (fb16_sched takes `at`), no clock setting. Standing rule: every definer function needs a signed-in, verified,
-- non-anonymous caller (coach_private.fb16_require, from 202612161020).
-- ROLLBACK: drop trigger end_claims_on_unlink on public.academy_links; drop functions coach_private.end_claims_on_unlink, public.duplicate_hints, merge_batches, confirm_merge, claim_class, withdraw_claim, possible_claims, decide_claim and coach_private.fb16_norm,
-- fb16_dup_score, fb16_sched, fb16_sched_match, fb16_apply_merge; drop tables public.class_merges, public.class_claims; alter table public.batches drop column merged_into.

alter table public.batches add column if not exists merged_into uuid references public.batches(id);

create or replace function coach_private.fb16_norm(s text) returns text language sql immutable set search_path = '' as $$
  select coalesce((select pg_catalog.string_agg(w, ' ' order by ord) from pg_catalog.unnest(pg_catalog.string_to_array(pg_catalog.regexp_replace(pg_catalog.lower(coalesce(s, '')), '[^[:alnum:]]+', ' ', 'g'), ' ')) with ordinality t(w, ord)
    where w <> '' and w not in ('class','classes','batch','batches','the','a','an','and','for','of','with','session','sessions','group')), '');
$$;

-- Score of one pair: same normalized name +2, same weekday and start within 15 minutes +2, same normalized room +1, same teacher +1. Shown at >= 3.
create or replace function coach_private.fb16_dup_score(name_a text, name_b text, sched boolean, room_a text, room_b text, teach_a text, teach_b text) returns integer language sql immutable set search_path = '' as $$
  select (case when coach_private.fb16_norm(name_a) <> '' and coach_private.fb16_norm(name_a) = coach_private.fb16_norm(name_b) then 2 else 0 end)
       + (case when coalesce(sched, false) then 2 else 0 end)
       + (case when coach_private.fb16_norm(room_a) <> '' and coach_private.fb16_norm(room_a) = coach_private.fb16_norm(room_b) then 1 else 0 end)
       + (case when coach_private.fb16_norm(teach_a) <> '' and coach_private.fb16_norm(teach_a) = coach_private.fb16_norm(teach_b) then 1 else 0 end);
$$;

-- Weekday and start (minutes) of a class's sessions in 90 days up to `at`; the time is a parameter, never a setting.
create or replace function coach_private.fb16_sched(b uuid, tz text, at timestamptz) returns table(dow integer, mins integer) language sql stable security definer set search_path = '' as $$
  select distinct pg_catalog.date_part('dow', s.starts_at at time zone tz)::int,
         (pg_catalog.date_part('hour', s.starts_at at time zone tz) * 60 + pg_catalog.date_part('minute', s.starts_at at time zone tz))::int
  from public.class_sessions s where s.batch_id = b and s.status <> 'cancelled' and s.starts_at > at - interval '90 days' and s.starts_at < at + interval '90 days';
$$;
create or replace function coach_private.fb16_sched_match(a uuid, tza text, b uuid, tzb text, at timestamptz) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from coach_private.fb16_sched(a, tza, at) x join coach_private.fb16_sched(b, tzb, at) y on x.dow = y.dow and abs(x.mins - y.mins) <= 15);
$$;

create table if not exists public.class_claims (
  id uuid primary key default gen_random_uuid(),
  coach_space_id uuid not null references public.academies(id),
  batch_id uuid not null references public.batches(id),
  academy_id uuid not null references public.academies(id),
  coach_user_id uuid not null references auth.users(id),
  status text not null default 'claimed' check (status in ('claimed','confirmed','merged','dismissed')),
  claimed_at timestamptz not null default now(),
  decided_at timestamptz,
  check (coach_space_id <> academy_id)
);
create unique index if not exists class_claims_one_open on public.class_claims(batch_id, academy_id) where status in ('claimed','confirmed');
create index if not exists class_claims_academy_idx on public.class_claims(academy_id, status);
alter table public.class_claims enable row level security;
revoke all on public.class_claims from public, anon, authenticated;
grant select on public.class_claims to authenticated;
drop policy if exists class_claims_read on public.class_claims;
-- The owner never reads this table directly (possible_claims returns four fields); only the claiming coach does.
create policy class_claims_read on public.class_claims for select to authenticated using (coach_private.fb16_caller_ok() and coach_user_id = auth.uid());

create table if not exists public.class_merges (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  keep_batch_id uuid not null references public.batches(id),
  drop_batch_id uuid not null references public.batches(id),
  claim_id uuid references public.class_claims(id),
  coach_user_id uuid references auth.users(id),
  status text not null default 'pending' check (status in ('pending','applied','cancelled')),
  owner_confirmed_at timestamptz,
  coach_confirmed_at timestamptz,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  check (keep_batch_id <> drop_batch_id)
);
create unique index if not exists class_merges_one_open on public.class_merges(drop_batch_id) where status = 'pending';
alter table public.class_merges enable row level security;
revoke all on public.class_merges from public, anon, authenticated;
grant select on public.class_merges to authenticated;
drop policy if exists class_merges_read on public.class_merges;
create policy class_merges_read on public.class_merges for select to authenticated using (coach_private.fb16_caller_ok() and (coach_private.owns_academy(academy_id) or coach_user_id = auth.uid()));

-- Applies one merge (never deletes). Inside an academy: students of the dropped class are enrolled in the kept class, the old enrolments end today, assigned
-- coaches follow the kept class. Across spaces: only the coach's own class is archived with a pointer; no child data crosses.
create or replace function coach_private.fb16_apply_merge(m public.class_merges) returns void language plpgsql security definer set search_path = '' as $$
begin
  if m.claim_id is null then
    insert into public.enrolments(academy_id, student_id, batch_id, starts_on)
      select e.academy_id, e.student_id, m.keep_batch_id, current_date from public.enrolments e
      where e.academy_id = m.academy_id and e.batch_id = m.drop_batch_id and (e.ends_on is null or e.ends_on >= current_date)
      on conflict (academy_id, student_id, batch_id) do update set ends_on = null where public.enrolments.ends_on is not null and public.enrolments.ends_on < current_date;
    update public.enrolments set ends_on = case when starts_on > current_date then starts_on else current_date end where academy_id = m.academy_id and batch_id = m.drop_batch_id and (ends_on is null or ends_on > current_date);
    update public.academy_staff set batch_ids = case when m.keep_batch_id = any (batch_ids) then pg_catalog.array_remove(batch_ids, m.drop_batch_id)
        else pg_catalog.array_append(pg_catalog.array_remove(batch_ids, m.drop_batch_id), m.keep_batch_id) end
      where academy_id = m.academy_id and m.drop_batch_id = any (batch_ids);
  else
    update public.class_claims set status = 'merged', decided_at = now() where id = m.claim_id;
  end if;
  update public.batches set merged_into = m.keep_batch_id, archived_at = coalesce(archived_at, now()) where id = m.drop_batch_id;
  update public.class_merges set status = 'applied', applied_at = now() where id = m.id;
end $$;
revoke all on function coach_private.fb16_norm(text), coach_private.fb16_dup_score(text, text, boolean, text, text, text, text), coach_private.fb16_sched(uuid, text, timestamptz),
  coach_private.fb16_sched_match(uuid, text, uuid, text, timestamptz), coach_private.fb16_apply_merge(public.class_merges) from public, anon, authenticated;

-- A claim never outlives the link (QA #610): when a link ends, the coach's open claims are dismissed and their pending merges cancelled.
create or replace function coach_private.end_claims_on_unlink() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'ended' and old.status is distinct from 'ended' then
    update public.class_merges set status = 'cancelled' where status = 'pending' and academy_id = new.academy_id and coach_user_id = new.coach_user_id and claim_id is not null;
    update public.class_claims set status = 'dismissed', decided_at = now() where academy_id = new.academy_id and coach_user_id = new.coach_user_id and status in ('claimed','confirmed');
  end if;
  return new;
end $$;
revoke all on function coach_private.end_claims_on_unlink() from public, anon, authenticated;
drop trigger if exists end_claims_on_unlink on public.academy_links;
create trigger end_claims_on_unlink after update of status on public.academy_links for each row execute function coach_private.end_claims_on_unlink();

-- Hints for the OWNER: pairs inside the academy and claimed coach classes against academy classes. Score >= 3 only. Never merges anything.
create or replace function public.duplicate_hints(target_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare tz text; res jsonb;
begin
  perform coach_private.fb16_require();
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  select a.timezone into tz from public.academies a where a.id = target_academy;
  -- Cheap checks first: the schedule match (two queries per pair) runs only for pairs that already share a name, room or teacher; at most 300 classes are compared.
  select coalesce(pg_catalog.jsonb_agg(z.h order by (z.h->>'score')::int desc, z.h->>'a_name'), '[]'::jsonb) into res from (
    select pg_catalog.jsonb_build_object('kind', 'within', 'a', q.xid, 'b', q.yid, 'a_name', q.xname, 'b_name', q.yname, 'claim_id', null,
      'score', q.base + case when coach_private.fb16_sched_match(q.xid, tz, q.yid, tz, now()) then 2 else 0 end) as h
    from (select x.id xid, y.id yid, x.name xname, y.name yname, coach_private.fb16_dup_score(x.name, y.name, false, x.room, y.room, x.instructor, y.instructor) base
      from (select * from public.batches b where b.academy_id = target_academy and b.archived_at is null and b.merged_into is null order by b.created_at, b.id limit 300) x
      join (select * from public.batches b where b.academy_id = target_academy and b.archived_at is null and b.merged_into is null order by b.created_at, b.id limit 300) y on y.id > x.id) q
    where q.base >= 1
    union all
    select pg_catalog.jsonb_build_object('kind', 'claim', 'a', null, 'b', q.yid, 'a_name', q.cname, 'b_name', q.yname, 'claim_id', q.cid,
      'score', q.base + case when coach_private.fb16_sched_match(q.cbid, (select ca.timezone from public.academies ca where ca.id = q.cacad), q.yid, tz, now()) then 2 else 0 end) as h
    from (select c.id cid, cb.id cbid, cb.academy_id cacad, cb.name cname, y.id yid, y.name yname, coach_private.fb16_dup_score(cb.name, y.name, false, cb.room, y.room, cb.instructor, y.instructor) base
      from public.class_claims c join public.batches cb on cb.id = c.batch_id and cb.archived_at is null
      join (select * from public.batches b where b.academy_id = target_academy and b.archived_at is null and b.merged_into is null order by b.created_at, b.id limit 300) y on true
      where c.academy_id = target_academy and c.status = 'claimed'
        and exists (select 1 from public.academy_links l where l.academy_id = c.academy_id and l.coach_user_id = c.coach_user_id and l.status = 'active')) q
    where q.base >= 1) z where (z.h->>'score')::int >= 3;
  return res;
end $$;

-- Merge. Inside one academy the owner merges at once; for a claimed coach class the owner proposes and the coach confirms (simple confirmation to both).
create or replace function public.merge_batches(keep_batch uuid, drop_batch uuid, claim uuid default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare k public.batches; d public.batches; c public.class_claims; m public.class_merges; mid uuid := gen_random_uuid();
begin
  perform coach_private.fb16_require();
  select * into k from public.batches b where b.id = keep_batch and b.archived_at is null and b.merged_into is null and coach_private.owns_academy(b.academy_id);
  if k.id is null or keep_batch = drop_batch then raise exception 'Not available' using errcode = '42501'; end if;
  if claim is null then
    select * into d from public.batches b where b.id = drop_batch and b.academy_id = k.academy_id and b.archived_at is null and b.merged_into is null;
    if d.id is null then raise exception 'Not available' using errcode = '42501'; end if;
    insert into public.class_merges(id, academy_id, keep_batch_id, drop_batch_id, owner_confirmed_at) values (mid, k.academy_id, k.id, d.id, now()) returning * into m;
    perform coach_private.fb16_apply_merge(m);
  else
    select * into c from public.class_claims cl where cl.id = claim and cl.academy_id = k.academy_id and cl.batch_id = drop_batch and cl.status = 'claimed'
      and exists (select 1 from public.academy_links l where l.academy_id = cl.academy_id and l.coach_user_id = cl.coach_user_id and l.status = 'active') for update;
    if c.id is null then raise exception 'Not available' using errcode = '42501'; end if;
    if not exists (select 1 from public.batches b where b.id = c.batch_id and b.archived_at is null and b.merged_into is null) then raise exception 'Not available' using errcode = '42501'; end if;
    insert into public.class_merges(id, academy_id, keep_batch_id, drop_batch_id, claim_id, coach_user_id, owner_confirmed_at) values (mid, k.academy_id, k.id, c.batch_id, c.id, c.coach_user_id, now());
  end if;
  return mid;
end $$;

-- The coach's side. For a claimed class this applies the merge; for nothing else is there a coach confirmation.
create or replace function public.confirm_merge(target_merge uuid) returns text language plpgsql security definer set search_path = '' as $$
declare m public.class_merges;
begin
  perform coach_private.fb16_require();
  select * into m from public.class_merges x where x.id = target_merge and x.coach_user_id = auth.uid() and x.claim_id is not null and x.status = 'pending'
    and exists (select 1 from public.academy_links l where l.academy_id = x.academy_id and l.coach_user_id = x.coach_user_id and l.status = 'active')
    -- Class re-check at confirm time (P232): both classes must still be open, and the coach must still own the one being merged away.
    and exists (select 1 from public.batches kb where kb.id = x.keep_batch_id and kb.academy_id = x.academy_id and kb.archived_at is null and kb.merged_into is null)
    and exists (select 1 from public.batches db where db.id = x.drop_batch_id and db.archived_at is null and db.merged_into is null and coach_private.owns_academy(db.academy_id)) for update of x;
  if m.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  update public.class_merges set coach_confirmed_at = now() where id = m.id returning * into m;
  perform coach_private.fb16_apply_merge(m);
  return 'applied';
end $$;

-- The coach tags one of their OWN classes for an academy they are linked to (explicit act, by academy id, never by name).
create or replace function public.claim_class(target_batch uuid, target_academy uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare b public.batches; new_id uuid := gen_random_uuid();
begin
  perform coach_private.fb16_require();
  select * into b from public.batches x where x.id = target_batch and x.archived_at is null and x.merged_into is null and coach_private.owns_academy(x.academy_id);
  if b.id is null or b.academy_id = target_academy
     or not exists (select 1 from public.academy_links l where l.academy_id = target_academy and l.coach_user_id = auth.uid() and l.status = 'active') then
    raise exception 'Not available' using errcode = '42501';
  end if;
  insert into public.class_claims(id, coach_space_id, batch_id, academy_id, coach_user_id) values (new_id, b.academy_id, b.id, target_academy, auth.uid());
  return new_id;
exception when unique_violation then raise exception 'Already claimed' using errcode = '22023';
end $$;

create or replace function public.withdraw_claim(target_claim uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  update public.class_claims set status = 'dismissed', decided_at = now() where id = target_claim and coach_user_id = auth.uid() and status in ('claimed','confirmed');
  if not found then raise exception 'Not available' using errcode = '42501'; end if;
  update public.class_merges set status = 'cancelled' where claim_id = target_claim and status = 'pending';
  return true;
end $$;

-- "Possibly yours": the owner sees four things only (name, schedule, venue, seats) of classes a LINKED coach tagged for this academy.
create or replace function public.possible_claims(target_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('claim_id', c.id, 'name', b.name, 'venue', b.room, 'seats', b.capacity,
      'schedule', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_char(date '2024-01-07' + s.dow, 'Dy') || ' ' || pg_catalog.lpad((s.mins / 60)::text, 2, '0') || ':' || pg_catalog.lpad((s.mins % 60)::text, 2, '0') order by s.dow, s.mins)
        from coach_private.fb16_sched(b.id, (select ca.timezone from public.academies ca where ca.id = b.academy_id), now()) s), '[]'::jsonb)) order by c.claimed_at)
    from public.class_claims c join public.batches b on b.id = c.batch_id and b.archived_at is null
    where c.academy_id = target_academy and c.status = 'claimed'
      and exists (select 1 from public.academy_links l where l.academy_id = c.academy_id and l.coach_user_id = c.coach_user_id and l.status = 'active')), '[]'::jsonb);
end $$;

create or replace function public.decide_claim(target_claim uuid, confirm boolean) returns text language plpgsql security definer set search_path = '' as $$
declare s text := case when confirm then 'confirmed' else 'dismissed' end;
begin
  perform coach_private.fb16_require();
  update public.class_claims c set status = s, decided_at = now() where c.id = target_claim and c.status = 'claimed' and coach_private.owns_academy(c.academy_id);
  if not found then raise exception 'Not available' using errcode = '42501'; end if;
  if not confirm then update public.class_merges set status = 'cancelled' where claim_id = target_claim and status = 'pending'; end if;
  return s;
end $$;

do $$ declare f text; begin
  foreach f in array array['duplicate_hints(uuid)','merge_batches(uuid,uuid,uuid)','confirm_merge(uuid)','claim_class(uuid,uuid)','withdraw_claim(uuid)','possible_claims(uuid)','decide_claim(uuid,boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
