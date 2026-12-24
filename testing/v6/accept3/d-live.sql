-- P303, rule 42 in the database: two options, the founder chooses the second; one line comes out. Everything is rolled back, so no other tester sees it.
\set ON_ERROR_STOP 0
begin;
insert into auth.users(id,email,email_confirmed_at,aud,role,instance_id) values('00000000-0000-4000-8000-000000000303','q303-admin@example.test',now(),'authenticated','authenticated','00000000-0000-0000-0000-000000000000');
insert into coach_private.provider_admins(user_id) values('00000000-0000-4000-8000-000000000303');
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000303","role":"authenticated","email":"q303-admin@example.test"}'; set local role authenticated;
select 'sync', public.library_copy_sync('[{"id":"theme|page.headline|drawing.ink-night|playful","place":"Page","label":"Headline","vars":[],"max":90,"options":["First line here","Second line here"]}]'::jsonb);
select 'save live 2', public.library_copy_save('theme|page.headline|drawing.ink-night|playful','["First line here","Second line here"]'::jsonb,2,(select (x->>'at')::timestamptz from jsonb_array_elements(public.library_copy_list()) x limit 1));
select 'publish', public.library_copy_publish('q303'); select 'release', version, copy from public.library_release order by version desc limit 1;
savepoint a; select 'live 3 of 2', public.library_copy_save('theme|page.headline|drawing.ink-night|playful','["First line here","Second line here"]'::jsonb,3,(select (x->>'at')::timestamptz from jsonb_array_elements(public.library_copy_list()) x limit 1)); rollback to a;
rollback;
select 'after rollback', count(*) from library_release;
