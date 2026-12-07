-- CANDIDATE (P119 task 2, C9, 7 Dec 2026): an Admin-role staff member reads the whole academy. NOT APPLIED. Builds on
-- 202612070320_staff_coach_read (staff_batch_list, Coach branches), 202612051510 (academy_staff, staff_role, role_capabilities).
-- Problem (review probe on #410): an Admin saw students = [] and get_coach_families raised 'Academy unavailable', because every
-- coach table is owner-only (academy_access = coach_private.owns_academy).
-- Matrix (src/staff/roles.ts MATRIX.admin = coach_private.role_capabilities 'admin', 12 capabilities): attendance_first,
-- attendance_correct, roster_view, roster_edit, fees_view, fees_edit, message_parents, trials_manage, class_page_publish,
-- profile_edit, staff_assistants, export_data. Not granted: staff_admins_coaches, transfer_ownership (D-04: only the owner manages
-- staff; an Admin sees the staff list read-only through list_staff, already in 202612051510).
-- Decision (P119, recommended, reversible): an ACTIVE Admin grant READS what roster_view, attendance_*, fees_view, message_parents
-- and trials_manage imply, academy-wide: batches (fee included, because fees_view), classes, attendance and its history, enrolments
-- and pauses, children, family contacts, invoices, payment claims, credit notes, reminders, fee plans, trial requests, announcements,
-- holidays, and feedback (recorded notes and the Admin's own drafts; never another author's draft). Safety notes stay owner-only
-- (an Admin gets the flags, ids only, like an assistant). WRITES are unchanged: every write still goes through the owner-only
-- policies and functions; widening Admin writes is a follow-up.
-- Additive only: one helper, permissive SELECT-only policies named staff_admin_read, and create-or-replace bodies of
-- staff_batch_list, get_coach_families and student_safety_flags that add an Admin branch (owner, assistant and Coach paths unchanged).
-- Tables that a hosted project lacks (a candidate not applied there) are skipped by the to_regclass guard; a table without
-- academy_id raises, so a gap can never be silent.
-- P120 (review MEDIUM on this candidate): fee_invoice_balances is security_invoker, so it reads fee_payments,
-- fee_payment_reversals and fee_credit_notes as the caller. Without Admin read on payments and reversals, an Admin saw a paid
-- invoice as fully due. The list now covers every table the balance view reads, plus academy_payment_settings (the UPI id the
-- Fees screen shows; fees_view). Test: tests/staff-admin-fee-reads-candidate.test.ts.
-- ROLLBACK: drop policy staff_admin_read on each table below; drop coach_private.staff_is_admin; re-run staff_batch_list,
-- get_coach_families and student_safety_flags from candidate 202612070320.

-- True only for the caller's ACTIVE Admin grant in that academy (owner, coach, assistant, revoked, stranger: false).
create or replace function coach_private.staff_is_admin(target_academy uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.academy_staff s
    where s.academy_id = target_academy and s.user_id = (select auth.uid()) and s.role = 'admin' and s.revoked_at is null);
$$;
revoke all on function coach_private.staff_is_admin(uuid) from public, anon;
grant execute on function coach_private.staff_is_admin(uuid) to authenticated;

do $$
declare t text;
begin
  foreach t in array array['batches','class_sessions','attendance','attendance_history','enrolments','enrolment_pauses','students',
    'student_contacts','fee_invoices','fee_payments','fee_payment_reversals','fee_payment_claims','fee_credit_notes','fee_reminders',
    'fee_plan_versions','academy_payment_settings','trial_requests',
    'batch_announcements','academy_holidays'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'academy_id') then
      raise exception 'staff_admin_read: % has no academy_id', t;
    end if;
    execute format('drop policy if exists staff_admin_read on public.%I', t);
    execute format('create policy staff_admin_read on public.%I for select to authenticated using (coach_private.staff_is_admin(academy_id))', t);
  end loop;
end $$;
drop policy if exists staff_admin_read on public.observations;
create policy staff_admin_read on public.observations for select to authenticated
  using (coach_private.staff_is_admin(academy_id) and (status <> 'draft' or author_id = (select auth.uid())));
drop policy if exists staff_admin_read on public.observation_recipients;
create policy staff_admin_read on public.observation_recipients for select to authenticated
  using (coach_private.staff_is_admin(academy_id)
    and exists (select 1 from public.observations o where o.id = observation_id and (o.status <> 'draft' or o.author_id = (select auth.uid()))));

create or replace function public.staff_batch_list(target_academy uuid) returns table(id uuid, name text, room text, instructor text)
language plpgsql stable security definer set search_path = '' as $$
declare mine uuid[] := coach_private.staff_coach_batches(target_academy);
  everything boolean := coach_private.owns_academy(target_academy) or coach_private.staff_is_admin(target_academy);
begin
  if auth.uid() is null or (not everything and cardinality(mine) = 0) then raise exception 'Academy unavailable' using errcode = '42501'; end if;
  return query select b.id, b.name, b.room, b.instructor from public.batches b
    where b.academy_id = target_academy and b.archived_at is null and (everything or b.id = any(mine)) order by b.name;
end $$;
revoke all on function public.staff_batch_list(uuid) from public, anon;
grant execute on function public.staff_batch_list(uuid) to authenticated;

create or replace function public.get_coach_families(target_academy uuid) returns table(
  student_id uuid,student_name text,status text,link_id uuid,request_id uuid,held_count integer,oldest_held_expires_at timestamptz
) language plpgsql security definer set search_path='' as $$
-- P119: the owner and an active Admin see every child; a Coach-role staff member only the children currently in their assigned batches.
declare is_owner boolean := coach_private.owns_academy(target_academy) or coach_private.staff_is_admin(target_academy);
begin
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
  -- P119: an active Admin gets the academy's flags (ids only, never the note text), like the owner's list.
  if coach_private.owns_academy(target_academy) or coach_private.staff_is_admin(target_academy) then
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
