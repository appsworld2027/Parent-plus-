// Q21 FAMILY ISOLATION round 2: photos/media, notifications, consent, report, disconnect, reaction removal, signal
// withdrawal, inbox, push, and bulk listings, with parent A's token against parent B's ids. Token is kept in memory only.
import { open, BASE } from './lib.mjs';
import { login } from './common.mjs';
import fs from 'node:fs';
const dir = new URL('..', import.meta.url).pathname;
const URL0 = 'https://zcgcnycnanqkbdlwojln.supabase.co', KEY = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
const { B_ids: B, sessions } = JSON.parse(fs.readFileSync(dir + 'isolation-api.json', 'utf8'));
const { browser, page } = await open();
let tok = null; page.on('request', r => { const a = r.headers()['authorization']; if (a && r.url().includes('/rest/v1/') && a.length > 100) tok = a; });
await login(page, BASE, 'parentA'); await page.waitForTimeout(4000); await browser.close();
const out = { attempts: [] };
async function call(label, method, path, body, auth, extraHeaders = {}) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=representation', ...extraHeaders };
  if (auth) headers.Authorization = auth;
  const r = await fetch(URL0 + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = (await r.text()).slice(0, 400);
  out.attempts.push({ who: auth ? 'parentA-token' : 'signed-out(public key)', label, method, path: path.replace(/[0-9a-f-]{36}/g, m => m.slice(0, 8)), status: r.status, response: text, leaked_B_data: /Kabir|parentB|231bd827|d6015ab2|d55fbc10|6488d3c4/.test(text) });
}
for (const auth of [tok, null]) {
  await call('list class_media (photos/videos)', 'GET', '/rest/v1/class_media?select=id,object_path,subject_ids', null, auth);
  await call('list storage bucket parentplus-class-media', 'POST', '/storage/v1/object/list/parentplus-class-media', { prefix: '', limit: 100 }, auth);
  await call('sign URL for guessed B media path', 'POST', `/storage/v1/object/sign/parentplus-class-media/${B.student}/x.jpg`, { expiresIn: 60 }, auth);
  await call('set media consent on B link', 'POST', '/rest/v1/rpc/parent_media_permission', { target_link: B.link, photos: true, videos: true, sharing: true }, auth);
  await call('remove reaction on B feedback', 'POST', '/rest/v1/rpc/remove_feedback_reaction', { target_handoff: B.handoff }, auth);
  for (const s of sessions) await call('withdraw B signal', 'POST', '/rest/v1/rpc/withdraw_parent_signal', { target_session: s, target_student: B.student }, auth);
  await call('report B thread', 'POST', '/rest/v1/rpc/submit_family_thread_report', { target_link: B.link, reason_in: 'Q21 isolation probe', request_key: '00000000-0000-4000-8000-0000000000q2'.replace('q2', '21') }, auth);
  await call('disconnect B link', 'POST', '/rest/v1/rpc/disconnect_parent_link', { target_link: B.link }, auth);
  await call('list parent_coach_links', 'GET', '/rest/v1/parent_coach_links?select=id,child_id,student_id', null, auth);
  await call('list feedback_reactions', 'GET', '/rest/v1/feedback_reactions?select=*', null, auth);
  await call('list family_thread_states', 'GET', '/rest/v1/family_thread_states?select=*', null, auth);
  await call('announcements rpc (notifications)', 'POST', '/rest/v1/rpc/get_parent_announcements', {}, auth);
  await call('coach inbox rpc as parent', 'POST', '/rest/v1/rpc/list_message_inbox', {}, auth);
  await call('coach parent-requests rpc as parent', 'POST', '/rest/v1/rpc/get_coach_parent_requests', {}, auth);
  await call('list push_subscriptions', 'GET', '/rest/v1/push_subscriptions?select=*', null, auth);
  await call('list family_events', 'GET', '/rest/v1/family_events?select=id,title,family_id', null, auth);
  await call('list family_todos', 'GET', '/rest/v1/family_todos?select=id,title,family_id', null, auth);
  await call('list family_moments', 'GET', '/rest/v1/family_moments?select=id,note,family_id', null, auth);
  await call('list students (coach table)', 'GET', '/rest/v1/students?select=id,name', null, auth);
  await call('list attendance (coach table)', 'GET', '/rest/v1/attendance?select=*', null, auth);
  await call('list observations (coach table)', 'GET', '/rest/v1/observations?select=*', null, auth);
}
out.summary = { attempts: out.attempts.length, any_leak: out.attempts.some(a => a.leaked_B_data), writes_not_refused: out.attempts.filter(a => a.method !== 'GET' && a.status < 300 && !/get_|list_|object\/list/.test(a.path)).map(a => `${a.who} ${a.label} ${a.status} ${a.response.slice(0, 100)}`) };
fs.writeFileSync(dir + 'isolation-api-round2.json', JSON.stringify(out, null, 2));
for (const a of out.attempts) console.log(a.who.slice(0, 12), '|', a.label, '|', a.status, '|', a.response.slice(0, 100).replace(/\n/g, ' '), a.leaked_B_data ? '  <<< LEAK' : '');
console.log(out.summary);
