// Free provider only (Groq); the development fake and the paid provider are never passed through. Has its own usage counter.
import { createWeekVoiceHandler, quotaAnswer } from './handler.ts';
import { selectTranscriber } from '../voice-draft/transcriber.ts';
const url = Deno.env.get('SUPABASE_URL') ?? '', pub = Deno.env.get('SUPABASE_ANON_KEY') ?? '', svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const t = () => AbortSignal.timeout(10000);
Deno.serve(createWeekVoiceHandler({
  transcriber: selectTranscriber({ GROQ_API_KEY: Deno.env.get('GROQ_API_KEY') ?? '' }),
  async verifyUser(token) { const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: pub, Authorization: `Bearer ${token}` }, signal: t() }); return r.ok ? await r.json() : null; },
  async ownsAcademy(academy, user, token) {
    const r = await fetch(`${url}/rest/v1/academies?select=id&id=eq.${academy}&owner_id=eq.${user}`, { headers: { apikey: pub, Authorization: `Bearer ${token}` }, signal: t() });
    return r.ok && (await r.json()).length === 1;
  },
  // Its own counter (candidate 202612231500): 10 a day and 60 in 30 days per coach.
  async reserveQuota(academy, user) {
    const r = await fetch(`${url}/rest/v1/rpc/reserve_week_voice`, { method: 'POST', headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_academy: academy, p_user: user }), signal: t() });
    return quotaAnswer(r.ok, r.ok ? '' : String((await r.json().catch(() => ({}))).code ?? ''));
  },
}));
