-- P436: an invited coach (sees art only) and look-alikes of children they do not see. Fictional, disposable, rolled back.
\set ON_ERROR_STOP 1
begin;
create function public.t(what text, q text) returns text language plpgsql as $$ declare r text; m text; c text; begin execute q into r; return what || ' => OK ' || left(coalesce(r,'(null)'),90); exception when others then get stacked diagnostics m = message_text, c = returned_sqlstate; return what || ' => ' || c || ' ' || m; end $$;
create function public.be(u int) returns void language sql as $$ select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-'||lpad(u::text,12,'0'),true) $$;
grant execute on function public.t(text,text), public.be(int) to authenticated;
delete from public.academy_staff where user_id='00000000-0000-4000-8000-000000000003';
insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) values ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000003','coach',array['00000000-0000-4000-8000-000000000021']::uuid[],'00000000-0000-4000-8000-000000000001');
insert into public.students(id,academy_id,name) select ('00000000-0000-4000-8000-0000000009'||lpad(i::text,2,'0'))::uuid,'00000000-0000-4000-8000-000000000011',n from unnest(array['Rehan Khan','Rohan Pal','Sumeet Rao','Vihan Das','Arun Jha','Ravina Roy']) with ordinality x(n,i);
insert into public.enrolments(academy_id,student_id,batch_id,starts_on) select '00000000-0000-4000-8000-000000000011',id,'00000000-0000-4000-8000-000000000022',current_date-60 from public.students where id::text like '%0000000009__';
set local role authenticated; select be(3);
create function pg_temp.note(n int, txt text) returns text language sql as $f$ select public.t('note '||txt, format($$select (public.save_observation('00000000-0000-4000-8000-000000000011',%L,0,'00000000-0000-4000-8000-000000000021',null,'student',array['00000000-0000-4000-8000-000000000031']::uuid[],%L,'recorded')).id is not null$$, '00000000-0000-4000-8000-00000000'||lpad(n::text,4,'0'), txt)) $f$;
create function pg_temp.words(txt text) returns text language sql as $f$ select public.t('words '||txt, format($$select public.v6_words_to_ask('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000031',%L)$$, txt)) $f$;
create function pg_temp.answer(txt text, w text) returns text language sql as $f$ select public.t('answer '||txt, format($$select public.v6_ordinary_words('00000000-0000-4000-8000-000000000031',%L,array[%L])$$, txt, w)) $f$;
select pg_temp.note(1,'Reehan danced'); select pg_temp.words('Reehan danced'); select pg_temp.answer('Reehan danced','Reehan'); select pg_temp.note(1,'Reehan danced');
select pg_temp.note(2,'We danced and clapped');
select pg_temp.words('Roohan sang'); select pg_temp.answer('Roohan sang','Roohan'); select pg_temp.note(3,'Roohan sang');
-- the same doubtful word all day
select count(*), min(x), max(x) from generate_series(1,24) i, lateral pg_temp.words('Reehan danced '||i) x;
select pg_temp.note(4,'Reehan danced once more');
select pg_temp.note(5,'We danced again'); select pg_temp.note(6,'Zaroon danced');
rollback;
