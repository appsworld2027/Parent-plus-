-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026), file 1 of 6: which parent agreed to what, with the new yes to AI notes (10-V6.6-CHANGES.md 6.6). Design: docs/engineering/DATABASE_CHANGES.md, 28 Dec 2026.
-- allow_ai_notes: "Still pictures from class videos may be read by an outside AI service to prepare the coach's notes. They are not kept." False until the parent says yes in their own account; a coach's own entry can neither
--   give it nor take it away. An older app that saves the parent's other three answers puts it back to no: whoever was not asked has not agreed.
-- class_media_agreements: yes or no for the children of a class, for whoever may write for that class. The agreements themselves (names, evidence) stay readable for the owner only, as before.
-- parent_media_choices: the parent's five answers in one step. It calls parent_media_permission, so there is one rule for who may answer and what is taken back.
-- The coach_private functions v66_* are shared by the files after this one.
-- Additive: one column with a default, one more column at the end of a view, new functions. Main's app is not touched by it. Safe to run twice. Needs 202611160014, 202612070500, 202612070510, 202612171200 and 202612231980.
-- ROLLBACK: supabase/candidates/202612281000_v66_class_notes.down.txt (files 1000 to 1040 together, after the way back of 1050).
do $$ begin
  if to_regprocedure('coach_private.staff_can_write_feedback(uuid,uuid)') is null or to_regprocedure('coach_private.owned_academy_ids()') is null or to_regprocedure('coach_private.staff_admin_academy_ids()') is null
    or not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = to_regclass('public.enrolment_pauses') and a.attname = 'away' and not a.attisdropped) or to_regprocedure('coach_private.consent_identity_current(uuid,uuid,uuid,text)') is null or to_regprocedure('public.parent_media_permission(uuid,boolean,boolean,boolean)') is null then
    raise exception '202612281000: apply 202611160014, 202612070500, 202612070510, 202612171200 and 202612231980 first; nothing applied'; end if;
  if (select string_agg(a.attname, ',' order by a.attnum) from pg_catalog.pg_attribute a where a.attrelid = 'public.coach_media_consents'::regclass and a.attnum > 0 and not a.attisdropped)
    not in ('event_id,academy_id,student_id,guardian_name,evidence_note,allow_photos,allow_videos,allow_parent_sharing,recorded_by,recorded_at,source', 'event_id,academy_id,student_id,guardian_name,evidence_note,allow_photos,allow_videos,allow_parent_sharing,recorded_by,recorded_at,source,allow_ai_notes') then
    raise exception '202612281000: the view coach_media_consents is not the one this file was written for; nothing applied'; end if;
end $$;

-- main is live: rather give way after half a second than hold it up, or stop a parent's answer in a deadlock (that is noticed after one second). Apply as ONE transaction; at 55P03 nothing is done, run it again.
do $$ begin perform pg_catalog.set_config('lock_timeout', '500ms', true); end $$;
alter table public.coach_media_consent_events add column if not exists allow_ai_notes boolean not null default false;
do $$ begin
  if not exists (select 1 from pg_catalog.pg_constraint where conrelid = 'public.coach_media_consent_events'::regclass and conname = 'ai_notes_only_from_a_parent') then
    alter table public.coach_media_consent_events add constraint ai_notes_only_from_a_parent check (not allow_ai_notes or source = 'parent_account'); end if;
end $$;
-- The text of 202611160014 with one column more.
create or replace view public.coach_media_consents with(security_invoker=true) as
  select c.event_id,c.academy_id,c.student_id,c.guardian_name,c.evidence_note,
    c.allow_photos and coach_private.consent_identity_current(c.academy_id,c.student_id,c.recorded_by,c.source) as allow_photos,
    c.allow_videos and coach_private.consent_identity_current(c.academy_id,c.student_id,c.recorded_by,c.source) as allow_videos,
    c.allow_parent_sharing and coach_private.consent_identity_current(c.academy_id,c.student_id,c.recorded_by,c.source) as allow_parent_sharing,
    c.recorded_by,c.recorded_at,c.source,
    coalesce((select e.allow_ai_notes and coach_private.consent_identity_current(e.academy_id,e.student_id,e.recorded_by,e.source) from public.coach_media_consent_events e
      where e.academy_id=c.academy_id and e.student_id=c.student_id and e.source='parent_account' order by e.event_id desc limit 1),false) as allow_ai_notes
  from (select distinct on(academy_id,student_id) * from public.coach_media_consent_events order by academy_id,student_id,event_id desc) c;

-- The academies the caller belongs to: owner, or a member of staff whose access was not taken away.
create or replace function coach_private.v66_my_academy_ids() returns setof uuid language sql stable security definer set search_path = '' as $$
  select coach_private.owned_academy_ids() union select s.academy_id from public.academy_staff s where s.user_id = (select auth.uid()) and s.revoked_at is null
$$;
-- The class the caller may write for, or one and the same refusal. When classes were made one, the dates of the old class belong to whoever teaches the one it was joined into. Any date and state: a note that was still on the phone belongs to its class, also when that was cancelled or moved meanwhile.
create or replace function coach_private.v66_class(target_session uuid) returns public.class_sessions language plpgsql stable security definer set search_path = '' as $$
declare c public.class_sessions;
begin
  select * into c from public.class_sessions s where s.id = target_session;
  if auth.uid() is null or c.id is null or not exists (
      with recursive g(id) as (select c.batch_id union select b.merged_into from public.batches b join g on b.id = g.id where b.academy_id = c.academy_id and b.merged_into is not null) select 1 from g where coach_private.staff_can_write_feedback(c.academy_id, g.id)) then raise exception 'Not available' using errcode = '42501', hint = 'access'; end if;
  return c;
end $$;
-- The children who were in that class on its date, in the academy's own time. One who left since counts; one who joined later, or was away between leaving and coming back, does not.
create or replace function coach_private.v66_children(c public.class_sessions) returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(e.student_id), '{}') from public.enrolments e join public.academies a on a.id = e.academy_id
   where e.academy_id = c.academy_id and e.batch_id = c.batch_id and e.starts_on <= (c.starts_at at time zone a.timezone)::date and (e.ends_on is null or e.ends_on >= (c.starts_at at time zone a.timezone)::date)
     and not exists (select 1 from public.enrolment_pauses w where w.enrolment_id = e.id and w.away and w.cancelled_at is null and (c.starts_at at time zone a.timezone)::date between w.paused_from and coalesce(w.paused_until, 'infinity'::date))
$$;
create or replace function coach_private.v66_agreed(target_academy uuid, target_student uuid, photos boolean, videos boolean, sharing boolean) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_media_consents c where c.academy_id = target_academy and c.student_id = target_student and (c.allow_photos or not photos) and (c.allow_videos or not videos) and (c.allow_parent_sharing or not sharing))
$$;
revoke all on function coach_private.v66_my_academy_ids(), coach_private.v66_class(uuid), coach_private.v66_children(public.class_sessions), coach_private.v66_agreed(uuid,uuid,boolean,boolean,boolean) from public, anon, authenticated;
grant execute on function coach_private.v66_my_academy_ids() to authenticated; -- the row rules of the next file ask it; it answers about the caller only

create or replace function public.class_media_agreements(p_academy uuid, p_session uuid) returns table(student_id uuid, photos boolean, videos boolean, sharing boolean, ai_notes boolean)
language plpgsql stable security definer set search_path = '' as $$
declare kids uuid[]; c public.class_sessions;
begin
  if p_session is null then
    if p_academy is null or p_academy not in (select coach_private.v66_my_academy_ids()) then raise exception 'Not available' using errcode = '42501', hint = 'access'; end if;
    kids := array(select s.id from public.students s where s.academy_id = p_academy and s.archived_at is null and (coach_private.staff_can_write_feedback(p_academy, null) or coach_private.staff_coach_sees_student(p_academy, s.id)));
  else
    c := coach_private.v66_class(p_session); if c.academy_id is distinct from p_academy then raise exception 'Not available' using errcode = '42501', hint = 'access'; end if; kids := coach_private.v66_children(c);
  end if;
  return query select k.id, coalesce(m.allow_photos, false), coalesce(m.allow_videos, false), coalesce(m.allow_parent_sharing, false), coalesce(m.allow_ai_notes, false)
    from pg_catalog.unnest(kids) k(id) left join public.coach_media_consents m on m.academy_id = p_academy and m.student_id = k.id order by k.id;
end $$;

create or replace function public.parent_media_choices(p_link uuid, p_photos boolean, p_videos boolean, p_sharing boolean, p_ai_notes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_photos is null or p_videos is null or p_sharing is null or p_ai_notes is null then raise exception 'Answer every question' using errcode = '22023', hint = 'form'; end if;
  perform public.parent_media_permission(p_link, p_photos, p_videos, p_sharing); -- who may answer, the record, and taking back what is no longer allowed; it holds the academy's row until the end
  update public.coach_media_consent_events e set allow_ai_notes = p_ai_notes from public.parent_coach_links l
    where l.id = p_link and e.event_id = (select max(x.event_id) from public.coach_media_consent_events x where x.academy_id = l.academy_id and x.student_id = l.student_id and x.source = 'parent_account' and x.recorded_by = auth.uid());
end $$;
create or replace function public.get_parent_media_choices() returns table(link_id uuid, allow_photos boolean, allow_videos boolean, allow_parent_sharing boolean, allow_ai_notes boolean, source text, recorded_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.id, c.allow_photos, c.allow_videos, c.allow_parent_sharing, c.allow_ai_notes, c.source, c.recorded_at from public.parent_coach_links l join public.coach_media_consents c on c.academy_id = l.academy_id and c.student_id = l.student_id
   where l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id)
$$;
revoke all on function public.class_media_agreements(uuid,uuid), public.parent_media_choices(uuid,boolean,boolean,boolean,boolean), public.get_parent_media_choices() from public, anon, service_role;
grant execute on function public.class_media_agreements(uuid,uuid), public.parent_media_choices(uuid,boolean,boolean,boolean,boolean), public.get_parent_media_choices() to authenticated;
notify pgrst, 'reload schema';
