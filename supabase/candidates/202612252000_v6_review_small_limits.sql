-- CANDIDATE, NOT APPLIED (final review of #763, QA-DEF-14610 to 14612). Apply after 202612231310, 202612231980 and 202612232140.
-- Three functions get a new body; same arguments, answers and grants. No table, row, policy or right changes. Re-runnable.
--   submit_page_enquiry          14610: three junk enquiries with a parent's number kept that parent out until the coach cleared them. Three (waiting, and a day) now count for number and name together; one number has nine.
--                                30 in an hour and 100 waiting for one coach stay.
--   request_makeup               14611: a make-up for a cancelled class only for a child who was in that class on that day (the academy's day), as the coach's own list already has it.
--   decide_academy_link_request  14612: counts the team of 30 under the lock that joining by invitation takes, so approvals at the same moment cannot pass it.
-- Remaining risk (14610): whoever uses nine enquiries under other names, or the parent's name too, can still keep one number out until the coach clears them, and can find out in that way that a number is waiting. The number is not proven, by decision (no text messages).
-- ROLLBACK: run submit_page_enquiry of 202612232140, request_makeup of 202612231980 and decide_academy_link_request of 202612231310 again. Never run those three files again on their own after this one.
do $$ begin
  if to_regprocedure('public.submit_page_enquiry(text,text,integer,text,text)') is null or to_regprocedure('public.v6_dismiss_enquiry(uuid)') is null or to_regprocedure('public.request_makeup(uuid,uuid)') is null
    or to_regprocedure('coach_private.enrolment_paused_on(uuid,date)') is null or to_regprocedure('public.decide_academy_link_request(uuid,boolean)') is null then
    raise exception '202612252000: apply the files named in its first line first; nothing applied'; end if;
end $$;

create or replace function public.submit_page_enquiry(p_ref text, parent_in text, age_in integer, phone_in text, message_in text) returns boolean language plpgsql security definer set search_path = '' as $$
declare owner uuid; pa text := btrim(coalesce(parent_in, '')); t text := nullif(btrim(coalesce(message_in, '')), ''); ph text := btrim(coalesce(phone_in, '')); digits text;
begin
  if p_ref is null then return false; end if;
  select c.user_id into owner from public.coach_pages c where c.status = 'shared' and c.token = coach_private.page_token_for_ref(p_ref);
  if owner is null then return false; end if;
  if age_in is null or age_in not between 2 and 17 or char_length(pa) not between 1 and 40 or pa !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]'
     or ph !~ '^\+?[0-9]{10,13}$' or char_length(coalesce(t, '')) > 200 then return false; end if;
  if not coach_private.page_text_ok(pa) or (t is not null and not coach_private.page_text_ok(t)) then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 11)); -- the lock of the other two request functions, so the limits hold across all three
  digits := pg_catalog.right(pg_catalog.regexp_replace(ph, '[^0-9]', '', 'g'), 10);
  if exists (select 1 from public.visitor_requests v where v.coach_user_id = owner and v.created_at > now() - interval '1 day'
             and pg_catalog.right(pg_catalog.regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = digits and v.child_age = age_in
             and lower(btrim(coalesce(v.parent_first_name, ''))) = lower(pa) and lower(btrim(coalesce(v.note, ''))) = lower(coalesce(t, ''))) then
    return true; -- the same enquiry again: same answer, nothing stored twice
  end if;
  -- A phone number is typed, never proven. So three are waiting and three a day at most for one parent (number and name), and nine for one number: somebody else's use of it does not keep the parent out.
  if exists (select 1 from (select count(*) filter (where v.status = 'new') waiting, count(*) filter (where v.status = 'new' and lower(btrim(coalesce(v.parent_first_name, ''))) = lower(pa)) mine_waiting,
        count(*) filter (where v.created_at > now() - interval '1 day') today, count(*) filter (where v.created_at > now() - interval '1 day' and lower(btrim(coalesce(v.parent_first_name, ''))) = lower(pa)) mine_today
      from public.visitor_requests v where v.coach_user_id = owner and pg_catalog.right(pg_catalog.regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = digits) n
    where n.mine_waiting >= 3 or n.mine_today >= 3 or n.waiting >= 9 or n.today >= 9) then return false; end if;
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.status = 'new') >= 100 then return false; end if;
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.status = 'new' and v.created_at > now() - interval '1 hour') >= 30 then return false; end if;
  insert into public.visitor_requests(coach_user_id, child_name, guardian_phone, note, child_age, parent_first_name, kind)
    values (owner, pa || E'\u2019s child', ph, t, age_in, pa, 'trial');
  return true;
end $$;

create or replace function public.request_makeup(target_session uuid, target_student uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare s record; why text; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id, status into s from public.class_sessions where id = target_session;
  if s.id is null or not exists (select 1 from public.parent_coach_links l where l.academy_id = s.academy_id and l.student_id = target_student and l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id)) then
    raise exception 'Not available' using errcode = '42501'; end if;
  if s.status = 'cancelled' and not exists (select 1 from public.class_sessions cs join public.academies a on a.id = cs.academy_id join public.enrolments e on e.batch_id = cs.batch_id and e.academy_id = cs.academy_id and e.student_id = target_student
      where cs.id = s.id and e.starts_on <= (cs.starts_at at time zone a.timezone)::date and (e.ends_on is null or e.ends_on >= (cs.starts_at at time zone a.timezone)::date)) then
    raise exception 'The child was not in this class on that day' using errcode = '22023'; end if;
  if s.status = 'cancelled' and exists (select 1 from public.class_sessions cs join public.academies a on a.id = cs.academy_id join public.enrolments e on e.batch_id = cs.batch_id and e.academy_id = cs.academy_id and e.student_id = target_student
      where cs.id = s.id and coach_private.enrolment_paused_on(e.id, (cs.starts_at at time zone a.timezone)::date)) then
    raise exception 'The child was away on that day' using errcode = '22023'; end if;
  if s.status = 'cancelled' then why := 'cancelled';
  elsif exists (select 1 from public.attendance a where a.session_id = s.id and a.student_id = target_student and a.status = 'excused') then why := 'excused';
  else raise exception 'Only an excused absence or a cancelled class can have a make-up' using errcode = '22023'; end if;
  insert into public.makeup_requests(academy_id, student_id, original_session_id, reason, requested_by) values (s.academy_id, target_student, s.id, why, auth.uid()) returning id into new_id;
  return new_id;
exception when unique_violation then raise exception 'A make-up was already requested for this class' using errcode = '22023';
end $$;

create or replace function public.decide_academy_link_request(target_request uuid, p_approve boolean) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare r public.academy_link_requests;
begin
  perform coach_private.fb16_require();
  if p_approve is null then raise exception 'Choose approve or decline' using errcode = '22023'; end if;
  select * into r from public.academy_link_requests x where x.id = target_request and coach_private.owns_academy(x.academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status <> 'pending' then raise exception 'This request is already answered' using errcode = '22023'; end if;
  if p_approve and not exists (select 1 from public.academy_staff g where g.academy_id = r.academy_id and g.user_id = r.coach_user_id and g.revoked_at is null) then
    -- Every coach has one academy of their own; joining before it exists would skip their set-up.
    if not exists (select 1 from public.academies a where a.owner_id = r.coach_user_id) then raise exception 'They have not finished setting up yet. Try again later.' using errcode = 'P0409'; end if;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(r.academy_id::text, 161020)); -- the 30-person limit: the lock of v6_accept_invite and accept_coach_invite
    if (select count(*) from public.academy_staff g where g.academy_id = r.academy_id and g.revoked_at is null) >= 30 then raise exception 'Your team is full' using errcode = 'P0409'; end if;
    insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by) values (r.academy_id, r.coach_user_id, 'coach', '{}'::uuid[], auth.uid());
  end if;
  update public.academy_link_requests set status = case when p_approve then 'approved' else 'declined' end, decided_at = now(), decided_by = auth.uid() where id = r.id;
  return true;
end $$;

revoke all on function public.submit_page_enquiry(text,text,integer,text,text) from public;
grant execute on function public.submit_page_enquiry(text,text,integer,text,text) to anon, authenticated;
revoke all on function public.request_makeup(uuid,uuid), public.decide_academy_link_request(uuid,boolean) from public, anon;
grant execute on function public.request_makeup(uuid,uuid), public.decide_academy_link_request(uuid,boolean) to authenticated;
