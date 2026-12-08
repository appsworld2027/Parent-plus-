-- DEV-ONLY QA fixture cleanup.
-- Install only on parentplus-dev (zcgcnycnanqkbdlwojln). Never add to production migrations.
-- The function only removes records owned by the run-scoped qa-* example.test users.
-- It does not delete Auth users; the CI runner deletes those through Supabase Auth Admin after this function succeeds.

create or replace function public.qa_cleanup_parent_plus_run(
  p_academy uuid default null,
  p_family uuid default null,
  p_coach uuid default null,
  p_parent uuid default null,
  p_staff uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_links uuid[] := array[]::uuid[];
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'QA cleanup requires the DEV service role' using errcode = '42501';
  end if;
  -- QA-DEF-301 follow-up (candidate 202612070100): open the invoice and assistant-log delete gate for THIS transaction
  -- only (is_local = true). The gate also requires the service_role JWT role checked above.
  perform pg_catalog.set_config('parentplus.qa_cleanup', 'on', true);

  if p_academy is null and p_family is null
     and p_coach is null and p_parent is null and p_staff is null then
    raise exception 'At least one run-owned fixture ID is required' using errcode = '22023';
  end if;

  if p_coach is not null and not exists (
    select 1 from auth.users u
    where u.id = p_coach and lower(u.email) like 'qa-coach-%@example.test'
  ) then
    raise exception 'Coach ID is not a run-owned QA account' using errcode = '42501';
  end if;
  if p_parent is not null and not exists (
    select 1 from auth.users u
    where u.id = p_parent and lower(u.email) like 'qa-parent-%@example.test'
  ) then
    raise exception 'Parent ID is not a run-owned QA account' using errcode = '42501';
  end if;
  if p_staff is not null and not exists (
    select 1 from auth.users u
    where u.id = p_staff and lower(u.email) like 'qa-staff-%@example.test'
  ) then
    raise exception 'Staff ID is not a run-owned QA account' using errcode = '42501';
  end if;

  if p_academy is not null and p_coach is null then
    raise exception 'Coach ID is required when cleaning an academy' using errcode = '22023';
  end if;
  if p_family is not null and p_parent is null then
    raise exception 'Parent ID is required when cleaning a family' using errcode = '22023';
  end if;

  if p_academy is not null and exists (select 1 from public.academies a where a.id = p_academy) then
    if p_coach is null or not exists (
      select 1 from public.academies a
      where a.id = p_academy and a.owner_id = p_coach and a.name like 'QA-%'
    ) then
      raise exception 'Academy is not owned by the supplied QA Coach' using errcode = '42501';
    end if;
  end if;
  if p_family is not null and exists (select 1 from public.parent_families f where f.id = p_family) then
    if p_parent is null or not exists (
      select 1 from public.parent_families f
      where f.id = p_family and f.owner_id = p_parent and f.name like 'QA-%'
    ) then
      raise exception 'Family is not owned by the supplied QA Parent' using errcode = '42501';
    end if;
  end if;

  select coalesce(array_agg(l.id), array[]::uuid[]) into v_links
  from public.parent_coach_links l
  where (p_academy is not null and l.academy_id = p_academy)
     or (p_family is not null and l.family_id = p_family);

  -- Thread rows and handoffs reference a link. Remove them before links.
  delete from public.family_thread_reads where link_id = any(v_links);
  delete from public.family_thread_reports where link_id = any(v_links);
  delete from public.family_thread_states where link_id = any(v_links);
  delete from public.family_messages
   where (p_academy is not null and academy_id = p_academy) or link_id = any(v_links);
  delete from public.parent_feedback_handoffs
   where p_academy is not null and academy_id = p_academy;

  -- The request and approved link have a nullable two-way reference. Break it
  -- explicitly, then delete both records before invitations, children or users.
  update public.parent_coach_links set approval_request_id = null
   where (p_academy is not null and academy_id = p_academy)
      or (p_family is not null and family_id = p_family);
  update public.parent_connection_requests set link_id = null
   where (p_academy is not null and academy_id = p_academy)
      or (p_family is not null and family_id = p_family);
  delete from public.parent_coach_links
   where (p_academy is not null and academy_id = p_academy)
      or (p_family is not null and family_id = p_family);
  delete from public.parent_connection_requests
   where (p_academy is not null and academy_id = p_academy)
      or (p_family is not null and family_id = p_family);

  -- Private invitation records must be removed before Auth users and children.
  delete from coach_private.parent_link_invites
   where (p_academy is not null and academy_id = p_academy)
      or (p_coach is not null and created_by = p_coach)
      or (p_parent is not null and consumed_by = p_parent);
  delete from coach_private.feedback_review_requests
   where p_academy is not null and academy_id = p_academy;
  delete from coach_private.roster_imports
   where p_academy is not null and academy_id = p_academy;
  delete from coach_private.roster_scan_usage
   where p_academy is not null and academy_id = p_academy;

  -- Parent-owned data.
  delete from public.family_events where p_family is not null and family_id = p_family;
  delete from public.family_moments where p_family is not null and family_id = p_family;
  delete from public.family_todos where p_family is not null and family_id = p_family;
  delete from public.family_children where p_family is not null and family_id = p_family;
  delete from public.parent_families where p_family is not null and id = p_family;

  -- Academy-owned feature data. Child rows are removed before their parent
  -- batches, students and academy. Views are intentionally not deleted.
  delete from public.push_sends
   where batch_id in (select b.id from public.batches b where p_academy is not null and b.academy_id = p_academy);
  delete from public.attendance_history where p_academy is not null and academy_id = p_academy;
  delete from public.attendance where p_academy is not null and academy_id = p_academy;
  delete from public.academy_assistant_batches where p_academy is not null and academy_id = p_academy;
  delete from public.academy_assistant_invite_batches where p_academy is not null and academy_id = p_academy;
  delete from public.academy_assistant_log where p_academy is not null and academy_id = p_academy;
  delete from public.academy_assistant_invites where p_academy is not null and academy_id = p_academy;
  delete from public.academy_assistants where p_academy is not null and academy_id = p_academy;
  delete from public.academy_holidays where p_academy is not null and academy_id = p_academy;
  delete from public.account_closure_requests where p_academy is not null and academy_id = p_academy;
  delete from public.account_requests where p_academy is not null and academy_id = p_academy;
  delete from public.batch_announcements where p_academy is not null and academy_id = p_academy;
  delete from public.batch_teaching_paths where p_academy is not null and academy_id = p_academy;
  delete from public.batch_venue_notes where p_academy is not null and academy_id = p_academy;
  delete from public.broadcast_log where p_academy is not null and academy_id = p_academy;
  delete from public.class_media where p_academy is not null and academy_id = p_academy;
  delete from public.class_reschedules where p_academy is not null and academy_id = p_academy;
  delete from public.class_sessions where p_academy is not null and academy_id = p_academy;
  delete from public.coach_followups where p_academy is not null and academy_id = p_academy;
  delete from public.coach_media_consent_events where p_academy is not null and academy_id = p_academy;
  delete from public.coach_photos where p_academy is not null and academy_id = p_academy;
  delete from public.enrolment_pauses where p_academy is not null and academy_id = p_academy;
  -- QA-DEF-301 (same gap): money v5 rows that point at invoices and the academy go first.
  delete from public.fee_reminders where p_academy is not null and academy_id = p_academy;
  delete from public.fee_payment_claims where p_academy is not null and academy_id = p_academy;
  delete from public.fee_credit_notes where p_academy is not null and academy_id = p_academy;
  delete from public.fee_payment_reversals where p_academy is not null and academy_id = p_academy;
  delete from public.fee_payments where p_academy is not null and academy_id = p_academy;
  delete from public.fee_invoices where p_academy is not null and academy_id = p_academy;
  delete from public.feedback_reactions where p_academy is not null and academy_id = p_academy;
  delete from public.makeup_offers where p_academy is not null and academy_id = p_academy;
  delete from public.observation_recipients where p_academy is not null and academy_id = p_academy;
  delete from public.observation_versions where p_academy is not null and academy_id = p_academy;
  delete from public.observations where p_academy is not null and academy_id = p_academy;
  delete from public.parent_signals where p_academy is not null and academy_id = p_academy;
  delete from public.student_safety_cards where p_academy is not null and academy_id = p_academy;
  delete from public.student_safety_notes where p_academy is not null and academy_id = p_academy;
  -- Owner notices reference support cases (no cascade): remove them first.
  delete from public.owner_notices where p_academy is not null and academy_id = p_academy;
  delete from public.support_cases where p_academy is not null and academy_id = p_academy;
  delete from public.trial_requests where p_academy is not null and academy_id = p_academy;
  delete from public.student_contacts where p_academy is not null and academy_id = p_academy;
  delete from public.enrolments where p_academy is not null and academy_id = p_academy;
  delete from public.students where p_academy is not null and academy_id = p_academy;
  -- QA-DEF-301: money settings reference the academy and fee plan versions reference batches (no cascade).
  delete from public.fee_plan_versions where p_academy is not null and academy_id = p_academy;
  delete from public.academy_payment_settings where p_academy is not null and academy_id = p_academy;
  delete from public.batches where p_academy is not null and academy_id = p_academy;
  delete from public.academies where p_academy is not null and id = p_academy;

  delete from public.profiles where id in (p_coach, p_parent, p_staff);

  return jsonb_build_object(
    'ok', true,
    'cleanup_scope', 'run-owned QA records only',
    'academy_id', p_academy,
    'family_id', p_family,
    'coach_user_id', p_coach,
    'parent_user_id', p_parent,
    'staff_user_id', p_staff
  );
end
$function$;

revoke all on function public.qa_cleanup_parent_plus_run(uuid, uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.qa_cleanup_parent_plus_run(uuid, uuid, uuid, uuid, uuid) to service_role;
