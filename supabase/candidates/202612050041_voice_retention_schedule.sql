-- CANDIDATE (Coach Plus, voice G2 fix 1, 5 Dec 2026, P38). Dev project only (parentplus-dev, ref in config/public-client.json). Safe to run twice.
-- Runs the voice-retention Edge Function hourly (pg_cron + pg_net). The function does the work with its own service role; the cron call carries only
-- the PUBLIC anon key (already shipped in every client), so no secret is stored. The function is idempotent and only removes data already expired.
-- ROLLBACK: select cron.unschedule('voice-retention');
create extension if not exists pg_net;
create extension if not exists pg_cron;
do $$ begin
  if exists (select 1 from cron.job where jobname = 'voice-retention') then perform cron.unschedule('voice-retention'); end if;
  perform cron.schedule('voice-retention', '17 * * * *', $job$
    select net.http_post(
      url := 'https://zcgcnycnanqkbdlwojln.supabase.co/functions/v1/voice-retention',
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjZ2NueWNuYW5xa2JkbHdvamxuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ0MTgxMTMsImV4cCI6MjEwOTk5NDExM30.JluQJhOjhl-4s43oueqnl4c9EZPxU1-sftKsy1H3QAY'),
      body := '{}'::jsonb);
  $job$);
end $$;
