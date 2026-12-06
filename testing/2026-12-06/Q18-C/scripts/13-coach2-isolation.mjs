// Q21: a coach of a SECOND fictional academy tries to read/change the first academy's parent-facing records.
import { open, snap, BASE, save } from './lib.mjs';
import { signupVia, dump, login } from './common.mjs';
import fs from 'node:fs';
const dir = new URL('..', import.meta.url).pathname;
const URL0 = 'https://zcgcnycnanqkbdlwojln.supabase.co', KEY = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
const iso = JSON.parse(fs.readFileSync(dir + 'isolation-api.json', 'utf8'));
const netA = JSON.parse(fs.readFileSync(dir + 'net-parentA-390.json', 'utf8')).captured;
const A = { link: '35474e84-c06d-4641-b5dc-f4a89afd963d', handoff: 'e6ac81a9-4018-442f-9933-a6f1391a3ac4', student: 'acd92d19-f5a4-4b25-a179-619e6945d87a', child: '9c3a5438-25ae-4cbc-b289-ad54fddd9d67', academy: '97f638df-7637-442d-b689-6df3e25dd9a4' };
const notes = [];
const { browser, page } = await open();
let tok = null; page.on('request', r => { const a = r.headers()['authorization']; if (a && r.url().includes('/rest/v1/') && a.length > 100) tok = a; });
try {
  await signupVia(page, BASE, '/', 'coach2');
  await page.getByLabel('Academy name', { exact: true }).waitFor({ timeout: 60000 });
  await page.getByLabel('Your name', { exact: true }).fill('Q21 Second Coach');
  await page.getByLabel('Academy name', { exact: true }).fill('Q21 Second Academy');
  await page.getByRole('button', { name: 'Create my workspace', exact: true }).click();
  await page.getByText('Needs you').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(3000);
  const b = await page.locator('body').innerText();
  notes.push(`coach2 UI shows first academy data: ${/Mira Test|Kabir Test|Q21 Fictional Academy|Q21 reply/.test(b)}`);
  await snap(page, 'core-parent-identity-X-012', '01-coach2-today');
  await page.getByRole('tab', { name: /Students/ }).click(); await page.waitForTimeout(2000);
  notes.push(`coach2 Students shows first academy students: ${/Mira Test|Kabir Test/.test(await page.locator('body').innerText())}`);
  await snap(page, 'core-parent-identity-X-012', '02-coach2-students');
} catch (e) { notes.push('ERR ' + String(e).slice(0, 200)); await dump(page, 'coach2'); }
await browser.close();
const attempts = [];
async function call(label, method, path, body) {
  const r = await fetch(URL0 + path, { method, headers: { apikey: KEY, Authorization: tok, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body ? JSON.stringify(body) : undefined });
  const t = (await r.text()).slice(0, 300); attempts.push({ who: 'coach2-token', label, method, path: path.replace(/[0-9a-f-]{36}/g, m => m.slice(0, 8)), status: r.status, response: t, leaked: /Mira|Kabir|Q21 fictional|Q21 reply|parentA|parentB/.test(t) });
}
if (tok) {
  await call('read first academy messages', 'GET', `/rest/v1/family_messages?select=*&link_id=eq.${A.link}`);
  await call('list all messages', 'GET', '/rest/v1/family_messages?select=id,body');
  await call('send coach message on first academy link', 'POST', '/rest/v1/rpc/send_family_message', { target_link: A.link, body_in: 'Q21 coach2 probe' });
  await call('list students', 'GET', '/rest/v1/students?select=id,name');
  await call('read student A', 'GET', `/rest/v1/students?select=*&id=eq.${A.student}`);
  await call('list attendance', 'GET', '/rest/v1/attendance?select=*');
  await call('list parent_coach_links', 'GET', '/rest/v1/parent_coach_links?select=*');
  await call('list feedback_reactions', 'GET', '/rest/v1/feedback_reactions?select=*');
  await call('list parent_signals', 'GET', '/rest/v1/parent_signals?select=*');
  await call('list families', 'GET', '/rest/v1/parent_families?select=*');
  await call('list children', 'GET', '/rest/v1/family_children?select=*');
  await call('coach inbox', 'POST', '/rest/v1/rpc/list_message_inbox', {});
  await call('disconnect first academy link', 'POST', '/rest/v1/rpc/disconnect_parent_link', { target_link: A.link });
  await call('list class_media', 'GET', '/rest/v1/class_media?select=*');
  await call('list observations', 'GET', '/rest/v1/observations?select=*');
}
const out = { notes, attempts, summary: { any_leak: attempts.some(a => a.leaked), writes_ok: attempts.filter(a => a.method === 'POST' && a.status < 300 && !/list_/.test(a.path)).map(a => a.label + ' ' + a.status + ' ' + a.response.slice(0, 80)) } };
fs.writeFileSync(dir + 'isolation-coach2.json', JSON.stringify(out, null, 2));
console.log(notes); for (const a of attempts) console.log(a.label, '|', a.status, '|', a.response.slice(0, 90), a.leaked ? '<<< LEAK' : ''); console.log(out.summary);
