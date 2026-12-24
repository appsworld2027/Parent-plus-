-- 202612231960 What a family reads as the name of a class (V6-R-26, AGENTS.md A8; QA-DEF-13319). NOT APPLIED until P125 applies it.
-- Why: a class may be named after its children ("Mira and Kabir"), and the parent's app prints that name, so every family of the class read another child's name.
-- What: a class name that names a child of the academy, one who left included, is answered as "Your class". Decided here, where the parent's data is read, so an older app is covered too.
--   Every function that answers a parent with a class name, all with the same arguments, columns, rows and grants as before:
--     get_parent_today_signals, get_parent_announcements, get_parent_teaching_paths (bodies of 202611290050), coach_private.parent_attendance_sessions (20261117090944), get_fee_payment_target (202612051400: the note on the payment).
--   Already safe, unchanged: get_shared_page_batches, page_timings, v6_page_extra (public pages: "Class group"); notify-batch (the push carries no name). No row rule lets a parent read public.batches or public.fee_invoices.
-- The coach's own screens keep the real name. Each class is judged once per call, not once a row: reading 500 names is the slow part.
-- Additive, no data changed, safe to run again. Apply after 202612231930, 202611290050, 202612051400 and 20261117090944. Rollback: run those three again; drop function coach_private.class_name_for_families(uuid, text).
do $$ begin
  if to_regprocedure('coach_private.text_names_child(text,text[],text)') is null or to_regprocedure('coach_private.parent_link_ok(uuid,uuid,uuid)') is null
    or to_regprocedure('coach_private.parent_attendance_sessions(uuid,date,timestamptz,uuid)') is null or to_regprocedure('public.get_fee_payment_target(uuid)') is null then
    raise exception '202612231960: apply 202612231930, 202611290050, 202612051400 and 20261117090944 first; nothing applied'; end if;
end $$;

create or replace function coach_private.class_name_for_families(target_academy uuid, class_name text) returns text language sql stable security definer set search_path = '' as $$
  select case when coach_private.text_names_child(class_name, array(select s.name from public.students s where s.academy_id = target_academy)) then 'Your class' else class_name end
$$;
revoke all on function coach_private.class_name_for_families(uuid, text) from public, anon, authenticated;

create or replace function public.get_parent_today_signals()
returns table(session_id uuid, student_id uuid, child_id uuid, batch_name text, starts_at timestamptz, kind text, changed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with mine as materialized (
    select distinct on (cs.id, l.student_id) cs.id as sid, l.student_id as stu, l.child_id as kid, b.id as bid, b.academy_id as aid, b.name as bname, cs.starts_at as at, ps.kind as k, ps.changed_at as changed
      from public.parent_coach_links l
      join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
      join public.class_sessions cs on cs.batch_id = e.batch_id and cs.academy_id = e.academy_id
      join public.batches b on b.id = cs.batch_id and b.academy_id = cs.academy_id and b.archived_at is null
      left join public.parent_signals ps on ps.session_id = cs.id and ps.student_id = l.student_id
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
       and cs.status = 'scheduled'
       and e.starts_on <= (now() at time zone 'Asia/Kolkata')::date and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
       and (cs.starts_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date
     order by cs.id, l.student_id, cs.starts_at
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.sid, m.stu, m.kid, s.title, m.at, m.k, m.changed from mine m join said s on s.bid = m.bid order by m.sid, m.stu
$$;

create or replace function public.get_parent_announcements()
returns table(id uuid, child_id uuid, batch_name text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with mine as materialized (
    select distinct on (a.id, l.child_id) a.id as ann, l.child_id as kid, b.id as bid, b.academy_id as aid, b.name as bname, a.body as words, a.created_at as at
      from public.parent_coach_links l
      join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
      join public.batch_announcements a on a.batch_id = e.batch_id and a.academy_id = e.academy_id
      join public.batches b on b.id = a.batch_id and b.academy_id = a.academy_id and b.archived_at is null
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
       and a.created_at > now() - interval '7 days'
       and (a.created_at at time zone 'Asia/Kolkata')::date >= e.starts_on and (e.ends_on is null or (a.created_at at time zone 'Asia/Kolkata')::date <= e.ends_on)
     order by a.id, l.child_id
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.ann, m.kid, s.title, m.words, m.at from mine m join said s on s.bid = m.bid order by m.ann, m.kid
$$;

create or replace function public.get_parent_teaching_paths()
returns table(batch_id uuid, child_id uuid, batch_name text, version integer, stages jsonb, approved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with mine as materialized (
    select distinct on (p.batch_id, l.child_id) p.batch_id as bid, l.child_id as kid, b.academy_id as aid, b.name as bname, p.version as v, p.stages as st, p.created_at as at
      from public.parent_coach_links l
      join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
      join public.batch_teaching_paths p on p.batch_id = e.batch_id and p.academy_id = e.academy_id
      join public.batches b on b.id = p.batch_id and b.academy_id = p.academy_id
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id) and b.archived_at is null
       and (e.starts_on is null or e.starts_on <= (now() at time zone 'Asia/Kolkata')::date)
       and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
     order by p.batch_id, l.child_id, p.version desc
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.bid, m.kid, s.title, m.v, m.st, m.at from mine m join said s on s.bid = m.bid order by m.bid, m.kid
$$;

create or replace function coach_private.parent_attendance_sessions(
 target_child uuid,target_day date,after_start timestamptz default null,after_id uuid default null
) returns table(session_id uuid,academy_id uuid,academy_name text,batch_name text,starts_at timestamptz,ends_at timestamptz,session_status text,attendance_status text)
language plpgsql volatile security definer set search_path='' as $$
begin
 if not coach_private.parent_attendance_actor_eligible() then raise exception 'Parent operation not permitted' using errcode='42501'; end if;
 if target_child is null or target_day is null or (after_start is null)<>(after_id is null) then
   raise exception 'Invalid session request' using errcode='22023';
 end if;
 return query
 with mine as materialized (
  select c.id as sid,a.id as aid,a.name as aname,b.id as bid,b.name as bname,c.starts_at as begins,c.ends_at as finishes,c.status as state,t.status as mark
  from public.parent_coach_links l
  join public.parent_families f on f.id=l.family_id and f.owner_id=auth.uid()
  join public.family_children child on child.id=l.child_id and child.family_id=f.id and child.archived_at is null
  join public.parent_connection_requests r on r.id=l.approval_request_id and r.status='approved'
    and r.link_id=l.id and r.child_id=l.child_id and r.family_id=l.family_id
    and r.student_id=l.student_id and r.academy_id=l.academy_id and r.parent_user_id=l.parent_user_id
  join public.students s on s.id=l.student_id and s.academy_id=l.academy_id and s.archived_at is null
  join public.academies a on a.id=l.academy_id
  join public.enrolments e on e.student_id=s.id and e.academy_id=a.id
  join public.batches b on b.id=e.batch_id and b.academy_id=a.id and b.archived_at is null
  join public.class_sessions c on c.academy_id=a.id and c.batch_id=b.id
  left join public.attendance t on t.academy_id=a.id and t.session_id=c.id and t.student_id=s.id
  where l.child_id=target_child and l.parent_user_id=auth.uid() and l.active
    and l.guardian_email=coach_private.verified_guardian_email(auth.uid())
    and (c.starts_at at time zone a.timezone)::date=target_day
    and e.starts_on<=target_day and (e.ends_on is null or e.ends_on>=target_day)
    and (after_start is null or (c.starts_at,c.id)>(after_start,after_id))
  order by c.starts_at,c.id limit 50
 ), said as materialized (select d.bid,coach_private.class_name_for_families(d.aid,d.bname) as title from (select distinct m.bid,m.aid,m.bname from mine m) d)
 select m.sid,m.aid,m.aname,s.title,m.begins,m.finishes,m.state,m.mark from mine m join said s on s.bid=m.bid order by m.begins,m.sid;
end $$;

create or replace function public.get_fee_payment_target(target_invoice uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b record; s record;
begin
  if auth.uid() is null then raise exception 'Not available' using errcode = '42501'; end if;
  select * into b from public.fee_invoice_balances where id = target_invoice;
  if b.id is null or not (coach_private.owns_academy(b.academy_id) or coach_private.parent_linked_to_invoice(target_invoice)) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select upi_vpa, payee_name into s from public.academy_payment_settings where academy_id = b.academy_id;
  return jsonb_build_object('invoice_id', b.id, 'amount_paise', case when b.voided_at is null then b.balance_paise else 0 end,
    'vpa', s.upi_vpa, 'payee', s.payee_name, 'note', btrim(coach_private.class_name_for_families(b.academy_id, b.batch_name) || ' ' || to_char(b.billing_month, 'YYYY-MM')),
    'open_claim', exists (select 1 from public.fee_payment_claims c where c.invoice_id = b.id and c.status = 'said_paid'));
end $$;
notify pgrst, 'reload schema';
