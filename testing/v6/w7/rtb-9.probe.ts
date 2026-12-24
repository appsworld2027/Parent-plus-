// Lane RTB: two assistants with a phone in another time zone; the owner tells them apart; a coach is removed while the app is open.
import { test, type Page } from '@playwright/test';
import { b, classNow, PASS, signIn, sql } from './real';
import { academyOf, buttons, keep, makeAccount, menu, phone, S, st, steps, tab } from './rtb';
const v = st(), ac = academyOf(v.owner);
test('assistants', async ({ browser }) => {
  test.setTimeout(200_000); console.log(classNow(v.owner, 5)); let n = 0;
  for (const [k, tz] of [['asst1', 'UTC'], ['asst2', 'America/New_York']] as const) { const p = await phone(browser, { timezoneId: tz }), s = steps(p, k, 520), mail = `rtb-as${++n}${v.id}@example.test`; await s('open', () => p.goto(v[k]), 2000); if (await b(p, /Open my invitation|Get started/).count()) await b(p, /Open my invitation|Get started/).first().click(); await p.waitForTimeout(500); await makeAccount(p, mail); await s('home', undefined, 3500); keep({ [k + 'Mail']: mail });
    if (n === 1) { await s('class', () => b(p, /^Open Beginners/).last().click(), 1200); console.log(await buttons(p)); await s('marked', () => b(p, /everyone present|all present/i).first().click(), 500); await s('saved', () => b(p, /^Save/).first().click(), 1500); console.log('ATT', sql(`select s.name,x.status from attendance x join students s on s.id=x.student_id where x.academy_id='${ac}'`)); } }
  const o = await phone(browser), w = steps(o, 'aso2', 600); await signIn(o, v.owner); await o.getByTestId('v6-today').waitFor(); await w('members', () => menu(o, /Academy/), 1500); await b(o, /^Meera Rao/).click(); await o.waitForTimeout(1500); await o.getByText('Assistants', { exact: true }).first().scrollIntoViewIfNeeded().catch(() => {}); await o.screenshot({ path: `${S}aso2-assistants.png` }); console.log((await o.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').split('Assistants')[1]?.slice(0, 700));
});
test('removed at once', async ({ browser, request }) => {
  test.setTimeout(200_000); const c = await phone(browser), o = await phone(browser), s = steps(c, 'rem', 420), mail = v.nehaMail; await signIn(c, mail); await c.getByTestId('v6-today').waitFor(); await c.waitForTimeout(1200);
  const t = (await (await request.post('http://127.0.0.1:54321/auth/v1/token?grant_type=password', { data: { email: mail, password: PASS }, headers: { apikey: 'x' } })).json()).access_token as string;
  const reads = async (when: string) => { const out: string[] = []; for (const x of ['students', 'class_sessions', 'attendance', 'observations', 'enrolments', 'batches']) { const r = await request.get(`http://127.0.0.1:54321/rest/v1/${x}?academy_id=eq.${ac}&select=*`, { headers: { authorization: `Bearer ${t}`, apikey: 'x' } }), j = await r.json(); out.push(`${x}=${Array.isArray(j) ? j.length : r.status()}`); }
    for (const f of ['staff_batch_list', 'v6_given_back', 'v6_academy_members']) { const r = await request.post(`http://127.0.0.1:54321/rest/v1/rpc/${f}`, { headers: { authorization: `Bearer ${t}`, apikey: 'x' }, data: f === 'v6_academy_members' ? { p_academy: ac } : { target_academy: ac } }); out.push(`${f}=${r.status()}`); } console.log(when, out.join(' ')); };
  await reads('before'); await signIn(o, v.owner); await o.getByTestId('v6-today').waitFor(); await menu(o, /Academy/); await b(o, /^Meera Rao/).click(); await b(o, `Remove ${mail}`).click(); await b(o, `Yes, remove ${mail}`).click(); await o.waitForTimeout(800); await reads('right after');
  await s('students', () => tab(c, 'Students'), 1800); await s('classes', () => tab(c, 'Classes'), 1800); await s('today', () => tab(c, 'Today'), 1800); await s('reload', () => c.reload(), 3500); console.log(await buttons(c)); await s('reload2', () => c.reload(), 3000); await s('continue', () => b(c, 'Continue').click(), 1500);
  const d = await phone(browser), e = steps(d, 'remd', 300); await signIn(d, mail); await e('signin', undefined, 3500); void ((p: Page) => p);
});
