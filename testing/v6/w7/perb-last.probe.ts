// W7 lane PERB, part 9: the administrator's and assistant's remaining work, the owner's typed name, and what each role can read directly.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PASS, b, dump, signIn, sql, watch } from './real';
const st = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', 'utf8')), A = `(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${st.owner}')`;
const mk = (p: Page, pre: string) => { const log = watch(p); let n = 0; return async (x: string, f: () => Promise<unknown>, w = 1300) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 180)); } await dump(p, `perb-${pre}${++n}-${x}`, w); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 600)); }; };
test('admin more', async ({ page: p }) => {
  const s = mk(p, 'e'); await signIn(p, st.admin); await p.getByTestId('v6-today').waitFor();
  await s('correct', async () => { await b(p, /Classes$/).last().click(); await b(p, /^Open Beginners/).first().click(); await b(p, /Attendance/).first().click(); await b(p, 'Absent').first().click(); await b(p, 'Done').click(); await p.getByLabel('Why is it changing?').fill('Came late'); await b(p, 'Save the change').click(); }, 2000);
  await s('review', async () => { await b(p, /Feedback$/).last().click(); await b(p, 'Whole group').click(); await p.getByLabel('Topic covered').fill('Shapes'); await b(p, 'Preview message').click(); }); await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500);
  await s('batch', async () => { await b(p, /Classes$/).last().click(); await b(p, /Thu 24/).click(); await p.waitForTimeout(500); await b(p, /Add a class/).first().click(); });
  await s('week', async () => { await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill('Fri 10am Toddlers'); await b(p, 'Read my schedule').click(); await b(p, /Confirm my week|Add|Save/).first().click(); }, 4000);
});
test('assistant more', async ({ page: p }) => {
  const s = mk(p, 'g'); await signIn(p, `perb-asst${st.id}@example.test`); await b(p, /^Open Beginners/).last().click(); await b(p, 'Mark everyone present').click(); await s('saved', () => b(p, 'Save attendance').click()); await s('again', async () => { if (await b(p, 'Back to classes').count()) await b(p, 'Back to classes').click(); await b(p, /^Open Beginners/).last().click(); });
});
test('typed name', async ({ browser }) => {
  const o = await (await browser.newContext()).newPage(); await signIn(o, st.owner); await o.getByTestId('v6-today').waitFor(); await b(o, 'Menu').click(); await b(o, /Academy/).click(); await b(o, /Meera Rao/).click(); await o.getByLabel('Coach name').fill('Kavya Menon'); await b(o, 'Create invite link').first().click(); const l = await o.getByLabel('Invite link', { exact: true }).first().inputValue();
  const c = await (await browser.newContext()).newPage(), mail = `perb-kavya${Date.now().toString(36)}@example.test`; await c.goto(l); await b(c, 'Create account').click(); await c.getByLabel('Email', { exact: true }).fill(mail); await c.getByLabel('Password', { exact: true }).fill(PASS); await c.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(c, 'Create account').click();
  await b(c, /Accept/).click(); await b(c, 'Looks right').click(); await c.waitForTimeout(1500); console.log('NAME unbroken:', JSON.stringify(await c.getByLabel('Name', { exact: true }).inputValue())); await c.screenshot({ path: '/tmp/claude-0/s/088294314898/scratchpad/shots/perb-noname.png' }); await c.reload(); await c.getByTestId('v6-profile').waitFor(); await c.waitForTimeout(1500); console.log('NAME after reload:', JSON.stringify(await c.getByLabel('Name', { exact: true }).inputValue()));
});
test('direct reads', async ({ request }) => {
  for (const [who, mail] of [['owner', st.owner], ['admin', st.admin], ['coach with Advanced', st.arjun], ['removed coach', st.nehaMail], ['assistant', `perb-asst${st.id}@example.test`]]) {
    const t = await (await request.post('http://127.0.0.1:54321/auth/v1/token?grant_type=password', { data: { email: mail, password: PASS } })).json(), out: string[] = [], id = sql(`select ${A}`)[0];
    for (const x of ['students', 'batches', 'class_sessions', 'attendance', 'observations', 'fee_invoices', 'academy_staff', 'academy_invites', 'enrolments']) { const r = await request.get(`http://127.0.0.1:54321/rest/v1/${x}?academy_id=eq.${id}&select=*`, { headers: { authorization: `Bearer ${t.access_token}` } }), j = await r.json(); out.push(`${x}=${Array.isArray(j) ? j.length : r.status()}`); }
    for (const f of ['list_staff', 'v6_role_requests', 'list_academy_link_requests']) { const r = await request.post(`http://127.0.0.1:54321/rest/v1/rpc/${f}`, { headers: { authorization: `Bearer ${t.access_token}` }, data: f === 'list_staff' ? { target_academy: id } : { p_academy: id } }); out.push(`${f}=${r.status()}`); }
    console.log(who, out.join(' '));
  }
});
