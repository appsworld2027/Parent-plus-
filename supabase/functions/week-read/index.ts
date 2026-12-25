// Free provider only (Groq). Off unless WEEK_READ_AI is exactly "on": then the app reads with its fixed rules, without a new version. Has its own usage counter.
import { createWeekReadHandler, quotaAnswer } from './handler.ts';
import { readerFor } from './reader.ts';
const url = Deno.env.get('SUPABASE_URL') ?? '', pub = Deno.env.get('SUPABASE_ANON_KEY') ?? '', svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
Deno.serve(createWeekReadHandler({
  on: Deno.env.get('WEEK_READ_AI') === 'on',
  reader: readerFor(Deno.env.get('GROQ_API_KEY') ?? ''),
  async verifyUser(token, signal) { const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: pub, Authorization: `Bearer ${token}` }, signal }); return r.ok ? await r.json() : null; },
  async ownsAcademy(academy, user, token, signal) {
    const r = await fetch(`${url}/rest/v1/academies?select=id&id=eq.${academy}&owner_id=eq.${user}`, { headers: { apikey: pub, Authorization: `Bearer ${token}` }, signal });
    return r.ok && (await r.json()).length === 1;
  },
  // Its own counter (candidate 202612254010): 10 a day and 60 in 30 days per coach.
  async reserveQuota(academy, user, signal) {
    const r = await fetch(`${url}/rest/v1/rpc/reserve_week_read`, { method: 'POST', headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_academy: academy, p_user: user }), signal });
    return quotaAnswer(r.ok, r.ok ? '' : String((await r.json().catch(() => ({}))).code ?? ''));
  },
}));
