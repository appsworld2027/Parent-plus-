-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026): calls the Edge Function picture-cleanup every ten minutes, which deletes the files of pictures that were taken back (202612281050). parentplus-dev only, as 202612170100 does for voice-retention, with the same secret.
-- Order: 202612281050, then deploy picture-cleanup (verify_jwt=false: it lets in only this secret or the service key), then this file. Before that nothing answers at the address.
-- READ BACK: a call without the secret answers 401; the job's rows in cron.job_run_details say succeeded; select count(*) from coach_private.picture_deletions where asked_at < now() - interval '1 hour' is 0.
-- ROLLBACK: select cron.unschedule('picture-cleanup');
begin;
do $$ begin
  if to_regprocedure('public.moment_pictures_to_delete(integer)') is null then raise exception '202612281060: apply 202612281050 first; nothing applied'; end if;
  if to_regnamespace('cron') is null or to_regnamespace('net') is null then raise exception '202612281060: needs pg_cron and pg_net; nothing applied'; end if;
  if not exists (select 1 from public.push_settings where name = 'retention_cron_secret') then raise exception '202612281060: the secret of 202612170100 is not there; nothing applied'; end if;
end $$;
select cron.unschedule('picture-cleanup') where exists (select 1 from cron.job where jobname = 'picture-cleanup');
select cron.schedule('picture-cleanup', '*/10 * * * *', $job$
  select net.http_post(url := 'https://zcgcnycnanqkbdlwojln.supabase.co/functions/v1/picture-cleanup',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-retention-secret', s.value), body := '{}'::jsonb)
    from public.push_settings s where s.name = 'retention_cron_secret' $job$);
commit;
