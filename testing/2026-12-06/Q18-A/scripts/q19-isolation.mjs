// Q19 lane A1 academy isolation: coach c1 (signed in through the app) tries to read coach a1's academy rows directly with its own token.
import { open, text, signIn, emailFor, shot } from './lib.mjs';
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync('/home/claude/qa-q19/config/public-client.json', 'utf8'));
const url = cfg.supabaseUrl || cfg.url || Object.values(cfg).find(v => typeof v === 'string' && v.includes('supabase.co'));
const key = cfg.supabasePublishableKey || cfg.supabaseAnonKey || cfg.anonKey || cfg.publishableKey || Object.values(cfg).find(v => typeof v === 'string' && /^(eyJ|sb_publishable)/.test(v));
const A_ACADEMY = '1f72f62a-429a-437e-9787-c41d5497755e', A_BATCH = 'cac53186-e73d-459b-a253-c9b7b12bec9c';
const { browser, page } = await open();
let AUTH = null; page.on('request', r => { const a = r.headers()['authorization']; if (r.url().includes('/rest/v1/') && a && a.split('.').length === 3 && !AUTH) AUTH = a; });
await signIn(page, emailFor('c1'));
const out = await page.evaluate(async ({ url, key, A_ACADEMY, A_BATCH, AUTH }) => {
  const tok = AUTH; const h = { apikey: key, Authorization: AUTH, 'Content-Type': 'application/json' };
  const res = {};
  for (const [name, path] of [['academies', `academies?id=eq.${A_ACADEMY}&select=id,name`], ['students', `students?academy_id=eq.${A_ACADEMY}&select=id`], ['class_sessions', `class_sessions?academy_id=eq.${A_ACADEMY}&select=id`], ['voice_notes', `voice_notes?academy_id=eq.${A_ACADEMY}&select=id`], ['batches', `batches?id=eq.${A_BATCH}&select=id`], ['own academies', 'academies?select=name']]) {
    const r = await fetch(`${url}/rest/v1/${path}`, { headers: h }); res[name] = `${r.status} ${(await r.text()).slice(0, 160)}`;
  }
  const r2 = await fetch(`${url}/rest/v1/rpc/announcement_audience`, { method: 'POST', headers: h, body: JSON.stringify({ p_batch_id: A_BATCH }) }); res['rpc announcement_audience(A batch)'] = `${r2.status} ${(await r2.text()).slice(0, 200)}`;
  return { hasToken: !!tok, res };
}, { url, key, A_ACADEMY, A_BATCH, AUTH });
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync('../isolation-c1-reads-a1.json', JSON.stringify(out, null, 1));
await shot(page, 'login-academy-isolation-X-001', '01-coach-c1-today');
await browser.close();
