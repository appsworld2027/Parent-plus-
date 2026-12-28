-- P342: an academy of 300 children and 12 classes, three a week for three years, every one reviewed (some 5,600 reviews, 67,000 lines). Run once on a database of testing/v6/p342/pg.sh after race.mts (it makes the people). Everything is taken back at the end.
\set ON_ERROR_STOP on
\timing off
begin;
set local session_replication_role = replica;
insert into public.batches(id, academy_id, name) select ('00000000-0000-4000-9000-' || lpad(b::text, 12, '0'))::uuid, '00000000-0000-4000-8000-000000000011', 'Group ' || b from generate_series(1, 12) b;
insert into public.students(id, academy_id, name) select ('00000000-0000-4000-9001-' || lpad(s::text, 12, '0'))::uuid, '00000000-0000-4000-8000-000000000011', 'Child' || s || ' Fictional' from generate_series(1, 300) s;
insert into public.enrolments(academy_id, student_id, batch_id, starts_on) select '00000000-0000-4000-8000-000000000011', ('00000000-0000-4000-9001-' || lpad(s::text, 12, '0'))::uuid, ('00000000-0000-4000-9000-' || lpad((1 + s % 12)::text, 12, '0'))::uuid, current_date - 1200 from generate_series(1, 300) s;
create temp table made as select gen_random_uuid() session, gen_random_uuid() review, b, n, ('00000000-0000-4000-9000-' || lpad(b::text, 12, '0'))::uuid batch, date_trunc('hour', now()) - n * interval '56 hours' + b * interval '1 minute' as at from generate_series(1, 12) b, generate_series(1, 468) n;
insert into public.class_sessions(id, academy_id, batch_id, starts_at, ends_at) select session, '00000000-0000-4000-8000-000000000011', batch, at, at + interval '1 hour' from made;
insert into public.class_reviews(id, academy_id, batch_id, session_id, coach_id, mode, aim) select review, '00000000-0000-4000-8000-000000000011', batch, session, '00000000-0000-4000-8000-000000000003', 'voice', 'yes' from made;
insert into public.class_notes(id, academy_id, batch_id, session_id, coach_id, review_id, section, student_id, body, source, quote)
  select gen_random_uuid(), '00000000-0000-4000-8000-000000000011', batch, session, '00000000-0000-4000-8000-000000000003', review, case when k > 2 then 'student' else 'class' end, case when k > 2 then ('00000000-0000-4000-9001-' || lpad((((k + n) % 25) * 12 + case when b = 1 then 12 else b - 1 end)::text, 12, '0'))::uuid end, repeat('A line about the class. ', 5), 'said', repeat('As it was said. ', 6) from made, generate_series(1, 12) k;
insert into public.class_note_skills(note_id, academy_id, pack, skill, value) select id, academy_id, 'drawing', s, case when random() < 0.5 then 'up' else 'work' end from public.class_notes, unnest(array['Focus', 'Balance']) s where student_id is not null;
insert into public.coach_reflections(id, academy_id, session_id, review_id, coach_id, body, theme, source) select gen_random_uuid(), '00000000-0000-4000-8000-000000000011', session, review, '00000000-0000-4000-8000-000000000003', 'Too long', 'Timing', 'said' from made;
update public.academy_staff set batch_ids = array(select id from public.batches where academy_id = '00000000-0000-4000-8000-000000000011') where user_id = '00000000-0000-4000-8000-000000000003';
insert into public.class_activity_ticks(session_id, activity_key, activity_name, coach_id, academy_id, batch_id) select session, 'own:activity ' || k, 'Activity ' || k, '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000011', batch from made, generate_series(1, 4) k;
set local session_replication_role = origin;
analyze public.class_notes; analyze public.class_reviews; analyze public.class_activity_ticks; analyze public.class_note_skills; analyze public.coach_reflections; analyze public.class_sessions; analyze public.enrolments; analyze public.students;
select count(*) reviews, (select count(*) from public.class_notes) lines, (select count(*) from public.class_note_skills) skills from public.class_reviews;
create function pg_temp.ms(what text, q text) returns text language plpgsql as $$ declare t timestamptz; best numeric := 1e9; n bigint; begin for i in 1..5 loop t := clock_timestamp(); execute 'select count(*) from (' || q || ') x' into n; best := least(best, extract(epoch from clock_timestamp() - t) * 1000); end loop; return rpad(what, 62) || lpad(round(best, 1)::text, 8) || ' ms   ' || n || ' rows'; end $$;
\pset tuples_only on
\pset format unaligned
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true); set local role authenticated;
select pg_temp.ms('coach: a class, 20 dates', $q$select x::text from public.class_memory('00000000-0000-4000-8000-000000000011','00000000-0000-4000-9000-000000000005',null,20) x$q$);
select pg_temp.ms('coach: a class, 200 dates', $q$select x::text from public.class_memory('00000000-0000-4000-8000-000000000011','00000000-0000-4000-9000-000000000005',null,200) x$q$);
select pg_temp.ms('coach: all classes, 20 dates', $q$select x::text from public.class_memory('00000000-0000-4000-8000-000000000011',null,null,20) x$q$);
select pg_temp.ms('coach: a child, 200 lines', $q$select x::text from public.student_memory('00000000-0000-4000-8000-000000000011','00000000-0000-4000-9001-000000000004',null,200) x$q$);
select pg_temp.ms('coach: My teaching, 200 lines', $q$select x::text from public.my_teaching('00000000-0000-4000-8000-000000000011',null,200) x$q$);
select pg_temp.ms('coach: every line read directly (export), 1000 rows', $q$select x::text from (select * from public.class_notes where academy_id='00000000-0000-4000-8000-000000000011' order by id limit 1000 offset 30000) x$q$);
select pg_temp.ms('coach: every skill read directly (export), 1000 rows', $q$select x::text from (select * from public.class_note_skills where academy_id='00000000-0000-4000-8000-000000000011' order by note_id, skill limit 1000 offset 60000) x$q$);
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select pg_temp.ms('owner: a class, 20 dates', $q$select x::text from public.class_memory('00000000-0000-4000-8000-000000000011','00000000-0000-4000-9000-000000000005',null,20) x$q$);
select pg_temp.ms('owner: a child, 200 lines', $q$select x::text from public.student_memory('00000000-0000-4000-8000-000000000011','00000000-0000-4000-9001-000000000004',null,200) x$q$);
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000008', true);
select pg_temp.ms('a parent reads the lines directly: none', $q$select 1 from public.class_notes$q$);
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
do $$ declare t timestamptz := clock_timestamp(); s uuid; kids uuid[]; begin
  select id into s from public.class_sessions where batch_id = '00000000-0000-4000-9000-000000000005' order by starts_at desc limit 1; kids := array(select student_id from public.enrolments where batch_id = '00000000-0000-4000-9000-000000000005');
  perform public.save_class_review(jsonb_build_object('id', (select id from public.class_reviews where session_id = s), 'session', s, 'mode', 'voice', 'aim', 'yes'), (select jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'section', 'student', 'student', kids[1 + i % 25], 'body', repeat('x', 200), 'source', 'said', 'quote', repeat('y', 200))) from generate_series(1, 200) i), '[]', '[]', 1);
  raise notice 'coach: saving a review of 200 lines: % ms', round(extract(epoch from clock_timestamp() - t) * 1000, 1); end $$;
rollback;
