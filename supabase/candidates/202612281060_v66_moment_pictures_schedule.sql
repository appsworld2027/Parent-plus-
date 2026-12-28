-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026): calls the Edge Function moment-pictures every ten minutes, which deletes the files of pictures that were taken back (202612281050). parentplus-dev only, as 202612170100 does for voice-retention.
-- Order: 202612281050, then deploy moment-pictures (verify_jwt=false: it lets in only this secret, the service key, or a signed-in person who has just taken a picture back), then this file. Before that nothing answers at the address.
-- The secret is made here and read by the function from public.push_settings 'moment_pictures_secret' with the service key. It is never shown.
-- READ BACK: a call without the secret answers 401; select status, return_message from cron.job_run_details of the job; select count(*) from coach_private.picture_deletions where asked_at < now() - interval '1 hour' is 0.
-- ROLLBACK: select cron.unschedule('moment-pictures'); delete from public.push_settings where name = 'moment_pictures_secret';
begin;
do $$ begin
  if to_regprocedure('public.moment_pictures_to_delete(integer)') is null then raise exception '202612281060: apply 202612281050 first; nothing applied'; end if;
  if to_regnamespace('cron') is null or to_regnamespace('net') is null then raise exception '202612281060: needs pg_cron and pg_net; nothing applied'; end if;
end $$;
insert into public.push_settings(name, value) values ('moment_pictures_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (name) do nothing;
select cron.unschedule('moment-pictures') where exists (select 1 from cron.job where jobname = 'moment-pictures');
select cron.schedule('moment-pictures', '*/10 * * * *', $job$
  select net.http_post(url := 'https://zcgcnycnanqkbdlwojln.supabase.co/functions/v1/moment-pictures',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-retention-secret', s.value), body := '{}'::jsonb)
    from public.push_settings s where s.name = 'moment_pictures_secret' $job$);
commit;
