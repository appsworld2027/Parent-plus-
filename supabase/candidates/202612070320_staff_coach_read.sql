-- CANDIDATE (P116 item 1, C9, 7 Dec 2026): QA-DEF-5805 and QA-DEF-1507. NOT APPLIED. Builds on 202612051510 (academy_staff, staff_role),
-- 202612051200 (get_coach_families) and 202612010061 (student_safety_flags).
-- Problem: a staff member with the Coach role saw an empty workspace. Every coach table is readable by the owner only
-- (policy academy_access = coach_private.owns_academy), and get_coach_families / student_safety_flags refused non-owners.
-- Decision (P116, recommended, reversible; matches the Staff screen promise "A Coach sees only the batches you choose, takes
-- attendance and messages parents, and never sees fees"): a Coach READS the batches assigned in academy_staff.batch_ids, the
-- classes and attendance of those batches, the children currently enrolled in them (live enrolment, not archived), those children's
-- family contacts, and the feedback of those batches (recorded notes and the coach's own drafts; never another author's draft).
-- No fees, no owner setup, no other batch or academy, nothing after the grant is revoked. Admin access: candidate 202612070330.
-- P119 (review of #410): batches are read through public.staff_batch_list (id, name, room, instructor; never the fee), never a row
-- policy; archived children, archived batches and future-start enrolments are hidden from the Coach.
-- Additive only: two lookup helpers, one column-limited read function, permissive SELECT-only policies named staff_coach_read (writes stay owner-only), and two
-- create-or-replace function bodies that keep the owner and assistant paths byte-for-byte and add a Coach branch.
-- ROLLBACK: drop policy staff_coach_read on each table below; drop public.staff_batch_list and the two helpers; re-run get_coach_families from
-- migration 202612051200 and student_safety_flags from candidate 202612010061.

-- Assigned LIVE batches of the caller's ACTIVE Coach grant in one academy (archived batches dropped, P119); empty for everyone else.
create or replace function coach_private.staff_coach_batches(target_academy uuid) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce((select array_agg(b.id) from public.academy_staff s join public.batches b on b.academy_id = s.academy_id and b.id = any(s.batch_ids)
    where s.academy_id = target_academy and s.user_id = (select auth.uid()) and s.role = 'coach' and s.revoked_at is null and b.archived_at is null), '{}'::uuid[]);
$$;
-- True when the child is not archived and has a started, not-ended enrolment in one of the caller's assigned live batches (P119).
create or replace function coach_private.staff_coach_sees_student(target_academy uuid, target_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enrolments e join public.students st on st.id = e.student_id and st.academy_id = e.academy_id
    where e.academy_id = target_academy and e.student_id = target_student and st.archived_at is null
      and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date)
      and e.batch_id = any(coach_private.staff_coach_batches(target_academy)));
$$;
revoke all on function coach_private.staff_coach_batches(uuid), coach_private.staff_coach_sees_student(uuid, uuid) from public, anon;
grant execute on function coach_private.staff_coach_batches(uuid), coach_private.staff_coach_sees_student(uuid, uuid) to authenticated;

-- P119 (review HIGH): NO row policy on public.batches for coaches. RLS filters rows, not columns, and authenticated has table-wide
-- SELECT, so a row policy would expose batches.monthly_fee_paise. Coaches read batches only through this column-limited function
-- (no fee column). The owner gets every live batch here too, so the client can use one call for every role.
drop policy if exists staff_coach_read on public.batches;
create or replace function public.staff_batch_list(target_academy uuid) returns table(id uuid, name text, room text, instructor text)
language plpgsql stable security definer set search_path = '' as $$
declare mine uuid[] := coach_private.staff_coach_batches(target_academy); everything boolean := coach_private.owns_academy(target_academy);
begin
  if auth.uid() is null or (not everything and cardinality(mine) = 0) then raise exception 'Academy unavailable' using errcode = '42501'; end if;
  return query select b.id, b.name, b.room, b.instructor from public.batches b
    where b.academy_id = target_academy and b.archived_at is null and (everything or b.id = any(mine)) order by b.name;
end $$;
revoke all on function public.staff_batch_list(uuid) from public, anon;
grant execute on function public.staff_batch_list(uuid) to authenticated;

drop policy if exists staff_coach_read on public.class_sessions;
create policy staff_coach_read on public.class_sessions for select to authenticated using (batch_id = any(coach_private.staff_coach_batches(academy_id)));
drop policy if exists staff_coach_read on public.attendance;
create policy staff_coach_read on public.attendance for select to authenticated using (batch_id = any(coach_private.staff_coach_batches(academy_id)));
drop policy if exists staff_coach_read on public.enrolments;
create policy staff_coach_read on public.enrolments for select to authenticated
  using (starts_on <= current_date and (ends_on is null or ends_on >= current_date) and batch_id = any(coach_private.staff_coach_batches(academy_id))
    and coach_private.staff_coach_sees_student(academy_id, student_id));
drop policy if exists staff_coach_read on public.students;
create policy staff_coach_read on public.students for select to authenticated
  using (archived_at is null and coach_private.staff_coach_sees_student(academy_id, id));
drop policy if exists staff_coach_read on public.student_contacts;
create policy staff_coach_read on public.student_contacts for select to authenticated using (coach_private.staff_coach_sees_student(academy_id, student_id)); -- archived children excluded inside the helper
drop policy if exists staff_coach_read on public.observations;
create policy staff_coach_read on public.observations for select to authenticated
  using (batch_id = any(coach_private.staff_coach_batches(academy_id)) and (status <> 'draft' or author_id = (select auth.uid())));
drop policy if exists staff_coach_read on public.observation_recipients;
create policy staff_coach_read on public.observation_recipients for select to authenticated
  using (batch_id = any(coach_private.staff_coach_batches(academy_id))
    and exists (select 1 from public.observations o where o.id = observation_id and (o.status <> 'draft' or o.author_id = (select auth.uid()))));

create or replace function public.get_coach_families(target_academy uuid) returns table(
  student_id uuid,student_name text,status text,link_id uuid,request_id uuid,held_count integer,oldest_held_expires_at timestamptz
) language plpgsql security definer set search_path='' as $$
declare is_owner boolean := coach_private.owns_academy(target_academy);
begin
  -- P116: the owner sees every child; a Coach-role staff member only the children currently in their assigned batches.
  if not is_owner and cardinality(coach_private.staff_coach_batches(target_academy)) = 0 then raise exception 'Academy unavailable' using errcode='42501'; end if;
  perform coach_private.end_left_access(l.student_id) from public.parent_coach_links l where l.academy_id=target_academy and l.active
    and (is_owner or coach_private.staff_coach_sees_student(target_academy, l.student_id));
  return query
  select s.id,s.name,
    case when l.id is not null then 'connected'
         when r.id is not null then 'requested'
         when coach_private.student_has_left(s.academy_id,s.id) then 'left'
         when exists(select 1 from coach_private.parent_link_invites i where i.academy_id=s.academy_id and i.student_id=s.id and not i.revoked and i.consumed_at is null and i.expires_at>now()) then 'invited'
         else 'not_invited' end,
    l.id,r.id,
    (select count(*)::integer from public.parent_feedback_handoffs h where h.academy_id=s.academy_id and h.student_id=s.id and h.state='awaiting_parent_link' and h.reviewed_at + interval '30 days' > clock_timestamp()),
    (select min(h.reviewed_at + interval '30 days') from public.parent_feedback_handoffs h where h.academy_id=s.academy_id and h.student_id=s.id and h.state='awaiting_parent_link' and h.reviewed_at + interval '30 days' > clock_timestamp())
  from public.students s
  left join public.parent_coach_links l on l.academy_id=s.academy_id and l.student_id=s.id and l.active
  left join public.parent_connection_requests r on r.academy_id=s.academy_id and r.student_id=s.id and r.status='pending'
  where s.academy_id=target_academy and s.archived_at is null and (is_owner or coach_private.staff_coach_sees_student(target_academy, s.id))
  order by s.name;
end $$;
revoke all on function public.get_coach_families(uuid) from public, anon;
grant execute on function public.get_coach_families(uuid) to authenticated;

create or replace function public.student_safety_flags(target_academy uuid)
returns setof uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if coach_private.owns_academy(target_academy) then
    return query select n.student_id from public.student_safety_notes n where n.academy_id = target_academy;
    return;
  end if;
  if exists (select 1 from coach_private.active_assistant(auth.uid()) x where x.academy_id = target_academy) then
    return query select n.student_id from public.student_safety_notes n
      where n.academy_id = target_academy
        and exists (select 1 from public.enrolments e
          join public.academy_assistant_batches ab on ab.batch_id = e.batch_id and ab.academy_id = e.academy_id
          join coach_private.active_assistant(auth.uid()) x on x.id = ab.assistant_id and x.academy_id = target_academy
          join public.students st on st.id = e.student_id and st.academy_id = e.academy_id and st.archived_at is null
          where e.student_id = n.student_id and e.academy_id = target_academy
            and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date));
    return;
  end if;
  -- P116: a Coach-role staff member gets the flagged children currently in their assigned batches (ids only, never text).
  if cardinality(coach_private.staff_coach_batches(target_academy)) > 0 then
    return query select n.student_id from public.student_safety_notes n
      where n.academy_id = target_academy and coach_private.staff_coach_sees_student(target_academy, n.student_id)
        and exists (select 1 from public.students st where st.id = n.student_id and st.academy_id = target_academy and st.archived_at is null);
    return;
  end if;
  raise exception 'Not available' using errcode = '42501';
end $$;
revoke all on function public.student_safety_flags(uuid) from public, anon;
grant execute on function public.student_safety_flags(uuid) to authenticated;
