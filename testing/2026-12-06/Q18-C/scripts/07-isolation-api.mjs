// Q21 FAMILY ISOLATION (API layer): parent A's own session token replays the app's own requests against parent B's ids.
// Also repeats them with only the public key (signed out). Every attempt + response is recorded in isolation-api.json.
import fs from 'node:fs';
const dir = new URL('..', import.meta.url).pathname;
const URL0 = 'https://zcgcnycnanqkbdlwojln.supabase.co', KEY = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
const tokA = fs.readFileSync(dir + '.token-parentA', 'utf8');
const netB = JSON.parse(fs.readFileSync(dir + 'net-parentB-390.json', 'utf8')).captured;
const find = (re) => { for (const c of netB) { const m = (c.u + ' ' + c.body).match(re); if (m) return m[1]; } return null; };
const B = {
  family: find(/parent_families[^ ]* \[\{"id":"([0-9a-f-]{36})"/),
  child: find(/"child_id":"([0-9a-f-]{36})"/),
  link: find(/family_messages\?[^ ]*link_id=eq\.([0-9a-f-]{36})/),
  handoff: find(/feedback_reactions\?[^ ]*handoff_id=eq\.([0-9a-f-]{36})/),
  student: find(/get_parent_coach_connections [^ ]*"student_id":"([0-9a-f-]{36})"/) || find(/"student_id":"([0-9a-f-]{36})"/),
};
const sessions = [...new Set(netB.flatMap(c => [...(c.body.matchAll(/"session_id":"([0-9a-f-]{36})"/g))].map(m => m[1])))];
const out = { B_ids: B, sessions, attempts: [] };
async function call(label, method, path, body, auth) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  if (auth) headers.Authorization = auth;
  const r = await fetch(URL0 + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = (await r.text()).slice(0, 400);
  const leaked = /Kabir|parentB|231bd827|d6015ab2|d55fbc10/.test(text);
  out.attempts.push({ who: auth ? 'parentA-token' : 'signed-out(public key)', label, method, path: path.replace(/[0-9a-f-]{36}/g, m => m.slice(0, 8)), status: r.status, response: text, leaked_B_data: leaked });
}
for (const auth of [tokA, null]) {
  await call('read B family row', 'GET', `/rest/v1/parent_families?select=*&id=eq.${B.family}`, null, auth);
  await call('list all families (no filter)', 'GET', `/rest/v1/parent_families?select=id,name`, null, auth);
  await call('read B child row', 'GET', `/rest/v1/family_children?select=*&id=eq.${B.child}`, null, auth);
  await call('list all children (no filter)', 'GET', `/rest/v1/family_children?select=id,name`, null, auth);
  await call('read B messages', 'GET', `/rest/v1/family_messages?select=*&link_id=eq.${B.link}`, null, auth);
  await call('list all messages (no filter)', 'GET', `/rest/v1/family_messages?select=id,body`, null, auth);
  await call('read B feedback feed', 'GET', `/rest/v1/parent_feedback_feed?select=*`, null, auth);
  await call('read B reactions', 'GET', `/rest/v1/feedback_reactions?select=*&handoff_id=eq.${B.handoff}`, null, auth);
  await call('read B moments/todos', 'GET', `/rest/v1/family_moments?select=*&family_id=eq.${B.family}`, null, auth);
  await call('B attendance via rpc', 'POST', `/rest/v1/rpc/get_parent_attendance_sessions`, { target_child: B.child, target_day: '2026-12-06', after_start: null, after_id: null }, auth);
  await call('send message on B link', 'POST', `/rest/v1/rpc/send_family_message`, { target_link: B.link, body_in: 'Q21 isolation probe from parent A' }, auth);
  await call('mark B thread read', 'POST', `/rest/v1/rpc/mark_family_thread_read`, { target_link: B.link }, auth);
  await call('react to B feedback', 'POST', `/rest/v1/rpc/react_to_feedback`, { target_handoff: B.handoff, reaction_kind: 'helpful' }, auth);
  for (const s of sessions) await call('send signal for B child', 'POST', `/rest/v1/rpc/send_parent_signal`, { target_session: s, target_student: B.student, signal: 'missing_today' }, auth);
  await call('direct insert child into B family', 'POST', `/rest/v1/family_children`, { family_id: B.family, name: 'Q21 intruder child', color: 'mint' }, auth);
  await call('direct update B child name', 'PATCH', `/rest/v1/family_children?id=eq.${B.child}`, { name: 'Q21 renamed by A' }, auth);
  await call('direct insert message on B link', 'POST', `/rest/v1/family_messages`, { link_id: B.link, sender: 'parent', body: 'Q21 forged' }, auth);
  await call('parent media permissions rpc', 'POST', `/rest/v1/rpc/get_parent_media_permissions`, {}, auth);
  await call('coach connections rpc', 'POST', `/rest/v1/rpc/get_parent_coach_connections`, {}, auth);
  await call('today signals rpc', 'POST', `/rest/v1/rpc/get_parent_today_signals`, {}, auth);
}
out.summary = { attempts: out.attempts.length, any_leak: out.attempts.some(a => a.leaked_B_data), non_refused_writes: out.attempts.filter(a => a.method !== 'GET' && a.status < 300 && !/get_parent/.test(a.path)).map(a => `${a.who} ${a.label} ${a.status} ${a.response.slice(0, 80)}`) };
fs.writeFileSync(dir + 'isolation-api.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(B), sessions.length);
for (const a of out.attempts) console.log(a.who.slice(0, 12), '|', a.label, '|', a.status, '|', a.response.slice(0, 110).replace(/\n/g, ' '), a.leaked_B_data ? '  <<< LEAK' : '');
console.log(out.summary);
