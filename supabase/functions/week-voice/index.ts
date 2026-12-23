// Free provider only (Groq); the development fake and the paid provider are never passed through. Shares the voice-note quota.
import { createWeekVoiceHandler } from './handler.ts';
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
  async reserveQuota(academy) {
    const r = await fetch(`${url}/rest/v1/rpc/reserve_voice_note`, { method: 'POST', headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ target_academy: academy }), signal: t() });
    if (r.ok) return 'ok'; return (await r.json()).code === 'P0002' ? 'limit_month' : 'limit';
  },
}));
