-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026), file 4 of 6: the memory of a class, a child and the coach's own teaching (10-V6.6-CHANGES.md 4.5, 6.4). Design: docs/engineering/DATABASE_CHANGES.md, 28 Dec 2026.
-- Rows only, at most 200 a page (20 when nothing is said). The sentences ("Needed practice in 3 classes") are made in the app. Newest first by the start of the class; rows with the same start always come together, so p_before never skips one.
-- Who sees what is the rule of the tables: the coach their own lines, while they belong to the academy; the owner every coach's class notes; My teaching lines only the coach who wrote them.
-- Additive: new functions only, nothing is written. Safe to run twice. After 202612281020.
-- ROLLBACK: supabase/candidates/202612281000_v66_class_notes.down.txt (files 1000 to 1040 together, after the way back of 1050).
do $$ begin if to_regprocedure('coach_private.v66_refuse(text,text)') is null then raise exception '202612281030: apply 202612281020 first; nothing applied'; end if; end $$;

-- The number of rows, or a refusal: not a member of this academy, or a page that is too big.
create or replace function coach_private.v66_page(target_academy uuid, wanted integer) returns integer language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or target_academy is null or target_academy not in (select coach_private.v66_my_academy_ids()) then perform coach_private.v66_refuse('access'); end if;
  if wanted not between 1 and 200 then perform coach_private.v66_refuse('limit'); end if;
  return coalesce(wanted, 20);
end $$;
create or replace function coach_private.v66_skills(target_note uuid) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('pack', s.pack, 'skill', s.skill, 'value', s.value) order by lower(s.skill)), '[]'::jsonb) from public.class_note_skills s where s.note_id = target_note
$$;
revoke all on function coach_private.v66_page(uuid,integer), coach_private.v66_skills(uuid) from public, anon, authenticated;

create or replace function public.class_memory(p_academy uuid, p_batch uuid, p_before timestamptz, p_limit integer)
returns table(session_id uuid, batch_id uuid, class_name text, starts_at timestamptz, ends_at timestamptz, cancelled boolean, coach_id uuid, coach_name text, mine boolean, review jsonb, notes jsonb, reflections jsonb, done jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); size integer := coach_private.v66_page(p_academy, p_limit); every boolean := coalesce(coach_private.owns_academy(p_academy), false); classes uuid[];
begin
  -- A class that others were joined into keeps their dates in the old classes: they belong to its history.
  if p_batch is not null then with recursive g(id) as (select p_batch union select b.id from public.batches b join g on b.merged_into = g.id where b.academy_id = p_academy) select array_agg(g.id) into classes from g; end if;
  return query with kept as (
    select r.id review_id, r.session_id, r.batch_id, r.coach_id from public.class_reviews r where r.academy_id = p_academy and (classes is null or r.batch_id = any(classes)) and (every or r.coach_id = me)
    union all select distinct null::uuid, n.session_id, n.batch_id, n.coach_id from public.class_notes n where n.academy_id = p_academy and n.review_id is null and (classes is null or n.batch_id = any(classes)) and (every or n.coach_id = me)
    union all select distinct null::uuid, m.session_id, s.batch_id, me from public.coach_reflections m join public.class_sessions s on s.id = m.session_id where m.academy_id = p_academy and m.coach_id = me and m.review_id is null and (classes is null or s.batch_id = any(classes))
      and not exists (select 1 from public.class_notes n where n.session_id = m.session_id and n.coach_id = me and n.review_id is null)
    -- Activities ticked and nothing else yet: a row of its own only where the coach has none above.
    union all select distinct null::uuid, t.session_id, t.batch_id, t.coach_id from public.class_activity_ticks t where t.academy_id = p_academy and (classes is null or t.batch_id = any(classes)) and (every or t.coach_id = me)
      and not exists (select 1 from public.class_reviews r where r.session_id = t.session_id and r.coach_id = t.coach_id) and not exists (select 1 from public.class_notes n where n.session_id = t.session_id and n.coach_id = t.coach_id and n.review_id is null)
      and not (t.coach_id = me and exists (select 1 from public.coach_reflections m where m.session_id = t.session_id and m.coach_id = me and m.review_id is null))
  ), page as (
    select k.*, s.starts_at, s.ends_at, s.status from kept k join public.class_sessions s on s.id = k.session_id where p_before is null or s.starts_at < p_before order by s.starts_at desc fetch first (size) rows with ties
  )
  select p.session_id, p.batch_id, b.name, p.starts_at, p.ends_at, p.status = 'cancelled', p.coach_id, f.display_name, p.coach_id is not distinct from me,
    (select pg_catalog.jsonb_build_object('id', r.id, 'revision', r.revision, 'mode', r.mode, 'seconds', r.seconds, 'aim', r.aim, 'pace', r.pace, 'topic', r.topic, 'course', r.course, 'course_month', r.course_month, 'course_week', r.course_week, 'lesson', r.lesson, 'saved_at', r.saved_at) from public.class_reviews r where r.id = p.review_id),
    (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', n.id, 'section', n.section, 'student', n.student_id, 'student_name', st.name, 'activity_key', n.activity_key, 'activity_name', n.activity_name, 'worked', n.worked, 'body', n.body, 'source', n.source, 'quote', n.quote, 'at_seconds', n.at_seconds,
        'edited', n.edited, 'safety', n.safety, 'capture', n.capture_id, 'created_at', n.created_at, 'skills', coach_private.v66_skills(n.id)) order by n.created_at, n.at_seconds nulls last, n.id), '[]'::jsonb)
      from public.class_notes n left join public.students st on st.id = n.student_id where n.session_id = p.session_id and (n.review_id = p.review_id or (p.review_id is null and n.review_id is null and n.coach_id is not distinct from p.coach_id))),
    (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', m.id, 'body', m.body, 'theme', m.theme, 'source', m.source, 'quote', m.quote, 'at_seconds', m.at_seconds, 'capture', m.capture_id, 'created_at', m.created_at) order by m.created_at, m.id), '[]'::jsonb)
      from public.coach_reflections m where m.coach_id = me and p.coach_id = me and m.session_id = p.session_id and m.review_id is not distinct from p.review_id),
    (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key', t.activity_key, 'name', t.activity_name) order by t.done_at, t.activity_key), '[]'::jsonb) from public.class_activity_ticks t where t.session_id = p.session_id and t.coach_id = p.coach_id)
  from page p join public.batches b on b.id = p.batch_id left join public.profiles f on f.id = p.coach_id order by p.starts_at desc, p.session_id, p.coach_id;
end $$;

create or replace function public.student_memory(p_academy uuid, p_student uuid, p_before timestamptz, p_limit integer)
returns table(note_id uuid, session_id uuid, batch_id uuid, class_name text, starts_at timestamptz, coach_id uuid, coach_name text, mine boolean, reviewed boolean, activity_key text, activity_name text, body text, source text, quote text, at_seconds integer, edited boolean, safety text, capture_id uuid, created_at timestamptz, skills jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); size integer := coach_private.v66_page(p_academy, p_limit); every boolean := coalesce(coach_private.owns_academy(p_academy), false);
begin
  if not exists (select 1 from public.students s where s.id = p_student and s.academy_id = p_academy) then perform coach_private.v66_refuse('access'); end if;
  return query select x.id, x.session_id, x.batch_id, b.name, x.starts_at, x.coach_id, f.display_name, x.coach_id is not distinct from me, x.review_id is not null, x.activity_key, x.activity_name, x.body, x.source, x.quote, x.at_seconds, x.edited, x.safety, x.capture_id, x.created_at, coach_private.v66_skills(x.id)
    from (select n.*, s.starts_at from public.class_notes n join public.class_sessions s on s.id = n.session_id
      where n.student_id = p_student and n.academy_id = p_academy and (every or n.coach_id = me) and (p_before is null or s.starts_at < p_before) order by s.starts_at desc fetch first (size) rows with ties) x
    join public.batches b on b.id = x.batch_id left join public.profiles f on f.id = x.coach_id order by x.starts_at desc, x.created_at, x.id;
end $$;

create or replace function public.my_teaching(p_academy uuid, p_before timestamptz, p_limit integer)
returns table(id uuid, body text, theme text, source text, quote text, at_seconds integer, capture uuid, created_at timestamptz, at timestamptz, session_id uuid, batch_id uuid, class_name text, reviewed boolean)
language plpgsql stable security definer set search_path = '' as $$
declare size integer := coach_private.v66_page(p_academy, p_limit);
begin
  return query select m.id, m.body, m.theme, m.source, m.quote, m.at_seconds, m.capture_id, m.created_at, coalesce(s.starts_at, m.created_at), m.session_id, s.batch_id, b.name, m.review_id is not null
    from public.coach_reflections m left join public.class_sessions s on s.id = m.session_id left join public.batches b on b.id = s.batch_id
    where m.coach_id = auth.uid() and m.academy_id = p_academy and (p_before is null or coalesce(s.starts_at, m.created_at) < p_before) order by coalesce(s.starts_at, m.created_at) desc fetch first (size) rows with ties;
end $$;
create or replace function public.my_captures(p_academy uuid, p_before timestamptz, p_limit integer)
returns table(id uuid, revision integer, session_id uuid, batch_id uuid, class_name text, starts_at timestamptz, students jsonb, mode text, purpose text, title text, words text, points jsonb, seconds integer, activity_key text, activity_name text, has_sound boolean, from_file boolean, with_ai boolean, share uuid, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare size integer := coach_private.v66_page(p_academy, p_limit);
begin
  return query select c.id, c.revision, c.session_id, c.batch_id, b.name, s.starts_at, (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', k.id, 'name', k.name) order by k.name, k.id), '[]'::jsonb) from public.capture_students x join public.students k on k.id = x.student_id where x.capture_id = c.id),
      c.mode, c.purpose, c.title, c.words, c.points, c.seconds, c.activity_key, c.activity_name, c.has_sound, c.from_file, c.with_ai, (select m.id from public.moment_shares m where m.capture_id = c.id and m.withdrawn_at is null), c.created_at
    from public.captures c left join public.class_sessions s on s.id = c.session_id left join public.batches b on b.id = c.batch_id
    where c.coach_id = auth.uid() and c.academy_id = p_academy and (p_before is null or c.created_at < p_before) order by c.created_at desc fetch first (size) rows with ties;
end $$;
revoke all on function public.class_memory(uuid,uuid,timestamptz,integer), public.student_memory(uuid,uuid,timestamptz,integer), public.my_teaching(uuid,timestamptz,integer), public.my_captures(uuid,timestamptz,integer) from public, anon, service_role;
grant execute on function public.class_memory(uuid,uuid,timestamptz,integer), public.student_memory(uuid,uuid,timestamptz,integer), public.my_teaching(uuid,timestamptz,integer), public.my_captures(uuid,timestamptz,integer) to authenticated;
notify pgrst, 'reload schema';
