// V4+ 15.07 scheduled push to opted-in coaches (D-V4P-L7-02). NOT DEPLOYED: deployed by the founder after merge (C2/C8). Called by the pg_cron job in
// candidate 202612160400 with header x-reminder-secret (verify_jwt = false in supabase/config.toml; the secret lives in public.push_settings, service role only).
// Uses the existing web-push path and VAPID keys (never creates them here); no new service. The text never carries child content (rule.ts pushBody).
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { createReminderHandler, type ReminderTarget } from './handler.ts';

const url = Deno.env.get('SUPABASE_URL') ?? '', service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const admin = createClient(url, service);
const same = (a: string, b: string) => { if (a.length !== b.length || !a) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

let secret = '';
const handler = createReminderHandler({
  authorised: req => same(req.headers.get('x-reminder-secret') ?? '', secret), // secret is read from push_settings at the start of each request
  now: () => new Date(),
  loadTargets: async () => {
    const keys = await admin.from('push_settings').select('name,value').in('name', ['vapid_public', 'vapid_private']);
    if (keys.error) throw keys.error;
    const m = Object.fromEntries((keys.data ?? []).map((x: { name: string; value: string }) => [x.name, x.value]));
    if (!m.vapid_public || !m.vapid_private) throw new Error('Push keys unavailable'); // fail closed: keys are created by notify-batch
    webpush.setVapidDetails('https://github.com/appsworld2027/parent-plus-', m.vapid_public, m.vapid_private);
    const r = await admin.rpc('coach_reminder_targets');
    if (r.error) throw r.error;
    type Row = { user_id: string; academy_id: string; timezone: string; before_class: boolean; end_of_day: boolean; holiday: boolean; endpoint: string; p256dh: string; auth: string };
    const by = new Map<string, ReminderTarget>();
    for (const row of (r.data ?? []) as Row[]) {
      const k = `${row.user_id}|${row.academy_id}`;
      let t = by.get(k);
      if (!t) {
        const i = await admin.rpc('coach_reminder_inputs', { target_academy: row.academy_id });
        if (i.error) throw i.error;
        t = { userId: row.user_id, academyId: row.academy_id, timezone: row.timezone, prefs: { beforeClass: row.before_class, endOfDay: row.end_of_day, holiday: row.holiday }, subs: [], input: i.data };
        by.set(k, t);
      }
      t.subs.push({ endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth });
    }
    return [...by.values()];
  },
  claim: async (u, k) => { const r = await admin.rpc('coach_reminder_claim', { target_user: u, key_in: k }); if (r.error) throw r.error; return r.data; },
  release: async (u, k) => { await admin.rpc('coach_reminder_release', { target_user: u, key_in: k }); },
  send: async (s, payload) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600, timeout: 10000 }); return 'sent'; }
    catch (e) { const c = (e as { statusCode?: number }).statusCode; return c === 404 || c === 410 ? 'gone' : 'failed'; }
  },
  forget: async e => { await admin.rpc('push_forget', { dead_endpoint: e }); },
});

Deno.serve(async (req: Request) => {
  try {
    const s = await admin.from('push_settings').select('value').eq('name', 'reminder_cron_secret').maybeSingle();
    secret = s.data?.value ?? '';
  } catch { secret = ''; }
  return handler(req); // 401 unless the header matches the stored secret (an empty stored secret never matches)
});
