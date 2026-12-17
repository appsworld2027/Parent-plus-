-- CANDIDATE (QA-DEF-6324, 17 Dec 2026). ADDITIVE. NOT APPLIED to any hosted project: P125 applies on parentplus-dev only (C2/C8), BEFORE deploying the new voice-retention function.
-- Why: voice-retention ran the service-role sweep for any caller holding the public anon key. It now needs the header x-retention-secret (value in public.push_settings
-- 'retention_cron_secret', service role only, same pattern as coach-reminders) or the service-role key as bearer. The hourly cron job is re-created to send the secret instead of the anon key.
-- Order: (1) apply this file, (2) deploy voice-retention (config verify_jwt=false: the function authorises itself), (3) read back: anon call => 401, cron call => 200.
-- ROLLBACK: re-run supabase/candidates/202612050041_voice_retention_schedule.sql (anon-bearer job) and delete from public.push_settings where name='retention_cron_secret'.
begin;
insert into public.push_settings(name, value) values ('retention_cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (name) do nothing;
do $$ begin
  if to_regnamespace('cron') is not null and to_regnamespace('net') is not null then
    perform cron.unschedule('voice-retention') where exists (select 1 from cron.job where jobname = 'voice-retention');
    perform cron.schedule('voice-retention', '17 * * * *', $job$
      select net.http_post(url := 'https://zcgcnycnanqkbdlwojln.supabase.co/functions/v1/voice-retention',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-retention-secret', s.value), body := '{}'::jsonb)
        from public.push_settings s where s.name = 'retention_cron_secret' $job$);
  end if;
end $$;
commit;
