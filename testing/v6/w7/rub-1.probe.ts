// Lane RUB: Forgot password on both admin pages, with the real login service.
import { writeFileSync, appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { PASS, sql } from './real';
import { APP, EV, GATE, account, api, ask, codeOf, earlier, hashOf, linkOf, localOnly, login, msg, type Call } from './rub-kit';
const N = Date.now().toString(36), at = (n: string) => `rub-${n}-${N}@example.test`, LOG = `${EV}Q280K2-forgot--log.txt`;
const say = (s: string) => { console.log(s); appendFileSync(LOG, s.replaceAll(N, 'NN') + '\n'); };
test.describe.configure({ mode: 'serial' });
test('server: who gets a yes, limits, time', async () => {
  writeFileSync(LOG, 'Forgot password, local login service and database, 6d8fa1d08. Fictional addresses.\n');
  for (const n of ['a', 'b', 'c']) await account(at(n), true); for (const n of ['coach', 'parent', 'uncon']) await account(at(n), n === 'uncon');
  sql(`update auth.users set email_confirmed_at=null where email='${at('uncon')}'`);
  const yes = async (e: unknown, t?: string) => { const r = await api('/rest/v1/rpc/library_admin_email', { p_email: e }, t); return `${r.s} ${JSON.stringify(r.j).slice(0, 160)}`; };
  for (const [n, e] of [['admin', at('a')], ['capitals', at('a').toUpperCase()], ['spaces', `  ${at('a')} `], ['tab', `\t${at('a')}`], ['coach', at('coach')], ['unknown', at('nobody')], ['unconfirmed admin', at('uncon')], ['empty', ''], ['null', null], ['percent', '%'], ['quote', "' or 1=1 --"], ['300 letters', 'x'.repeat(300)], ['1 MB', 'x'.repeat(1e6)], ['NUL', 'a\u0000b'], ['list', [at('a')]], ['object', { a: 1 }]] as const) say(`library_admin_email ${n}: ${await yes(e)}`);
  const time = async (e: string) => { const d: number[] = []; for (let i = 0; i < 60; i++) { const s = performance.now(); await yes(e); d.push(performance.now() - s); } return d.sort((x, y) => x - y)[30].toFixed(2); };
  say(`median ms: admin ${await time(at('a'))} coach ${await time(at('coach'))} unknown ${await time(at('nobody'))} admin again ${await time(at('a'))}`);
  const coach = (await login(at('coach'))).j.access_token;
  for (const f of ['library_admin_check', 'library_copy_list', 'library_course_list']) say(`coach signed in, ${f}: ${JSON.stringify(await api('/rest/v1/rpc/' + f, {}, coach)).slice(0, 200)}`);
  say(`coach writes to the admin list: ${JSON.stringify(await api('/rest/v1/provider_admins', {}, coach)).slice(0, 200)}`);
  for (const [n, e] of [['admin', at('c')], ['admin at once again', at('c')], ['coach (service itself)', at('coach')], ['unknown (service itself)', at('nobody')]]) say(`recover ${n}: ${JSON.stringify(await api('/auth/v1/recover', { email: e }))}`);
});
for (const p of ['index.html', 'courses.html']) test(`${p}: link, new password, other sessions`, async ({ browser }) => {
  const who = at(p === 'index.html' ? 'a' : 'b'), calls: Call[] = [], ctx = await browser.newContext({ viewport: { width: 390, height: 812 } }), page = await ctx.newPage(), con: string[] = [];
  page.on('console', m => con.push(m.text())); page.on('pageerror', e => con.push('ERR ' + e.message)); await localOnly(ctx, calls); await page.goto(`${APP}/admin/${p}`); say(`\n== ${p}`);
  await page.locator('#forgot').waitFor(); for (const [n, e] of [['coach', at('coach')], ['unknown', at('nobody')], ['unconfirmed admin', at('uncon')], ['long', 'x'.repeat(250) + '@example.test']]) say(`page, ${n}: ${await ask(page, e)}`);
  await page.screenshot({ path: `${EV}Q280K2-forgot--${p[0]}-refused.png` });
  for (const e of ['', 'abc', '<img src=x onerror=alert(1)>@x.y']) { await page.locator('#fpem').fill(e); await page.locator('#fp1 .btn').click(); await page.waitForTimeout(500); say(`page, odd ${JSON.stringify(e)}: shown=${JSON.stringify(await msg(page))} valid=${await page.locator('#fpem').evaluate((x: HTMLInputElement) => x.validity.valid)}`); }
  say(`recover calls so far: ${calls.filter(c => c.u.includes('recover')).length}`);
  say(`page, admin in capitals: ${await ask(page, ' ' + who.toUpperCase() + ' ')}`); await page.screenshot({ path: `${EV}Q280K2-forgot--${p[0]}-sent.png` });
  await page.locator('#fpback').click(); say(`page, Back then asked again at once: ${await ask(page, who)}; code field to be seen: ${await page.locator('#fpc').isVisible()}`); await page.screenshot({ path: `${EV}Q280K2-forgot--${p[0]}-again.png` });
  const other = (await login(who)).j, key = hashOf(who), code = codeOf(who); say(`code found: ${code.length} digits`);
  earlier(who); say(`asked again 2 min later: ${await ask(page, who)}; key changed: ${hashOf(who) !== key}`);
  await page.locator('#fpc').fill(code); await page.locator('#fp2 .btn').click(); await page.waitForTimeout(700); say(`old code after a new e-mail: ${await msg(page)}`);
  const now = codeOf(who), wrong = now === '111111' ? '222222' : '111111'; await page.locator('#fpc').fill(wrong); await page.locator('#fp2 .btn').click(); await page.waitForTimeout(700); say(`wrong code: ${await msg(page)}`);
  // the link, in another browser
  const c2 = await browser.newContext({ viewport: { width: 390, height: 812 } }), p2 = await c2.newPage(); const con2: string[] = []; p2.on('console', m => con2.push(m.text())); await localOnly(c2); const link = linkOf(hashOf(who), `${APP}/admin/${p}`);
  await p2.goto(link); await p2.locator('#fpn').waitFor(); await p2.waitForTimeout(500); say(`link in another browser: address ${p2.url()} ; step 3 shown ${await p2.locator('#fpn').isVisible()} ; storage ${await p2.evaluate(() => JSON.stringify({ s: { ...sessionStorage }, l: { ...localStorage }, c: document.cookie }).length)} chars; token in html ${await p2.evaluate(() => /eyJ/.test(document.documentElement.outerHTML))}`); await p2.screenshot({ path: `${EV}Q280K2-forgot--${p[0]}-new.png` });
  const save = async (a: string, b = a) => { await p2.locator('#fpn').fill(a); await p2.locator('#fpr').fill(b); await p2.locator('#fp3 .btn').click(); await p2.waitForTimeout(900); return p2.locator('#fpmsg').innerText().catch(() => 'page left'); };
  say(`short: ${await save('abc')} | not the same: ${await save('abcdefgh1', 'abcdefgh2')} | too long: ${await save('é'.repeat(40))} | the old one: ${await save(PASS)}`);
  say(`new password: ${JSON.stringify(await save('fictional-new-10'))}; address ${p2.url()}`); await p2.waitForTimeout(1500); await p2.screenshot({ path: `${EV}Q280K2-forgot--${p[0]}-in.png` });
  say(`after: sign-in form ${await p2.locator('#em').isVisible()}, app ${await p2.locator('#app').isVisible()}`); await p2.goBack().catch(() => null); await p2.waitForTimeout(800); say(`browser Back: ${p2.url().replace(/access_token=.*/, 'access_token=(STILL THERE)').replace(key, 'KEY')}; ${(await p2.locator('body').innerText().catch(() => '')).slice(0, 150).replace(/\n/g, ' | ')}`);
  say(`old password: ${(await login(who)).s}, new password: ${(await login(who, 'fictional-new-10')).s}; other device renews: ${(await api('/auth/v1/token?grant_type=refresh_token', { refresh_token: other.refresh_token })).s}; its old key still reads the admin check: ${JSON.stringify(await api('/rest/v1/rpc/library_admin_check', {}, other.access_token))}; ${JSON.stringify((await api('/auth/v1/user', undefined, other.access_token, 'GET')).s)}`);
  const p3 = await c2.newPage(); await p3.goto(link); await p3.waitForTimeout(900); say(`link a second time: ${p3.url()} ${await p3.locator('#fpmsg').innerText()}`); await p3.screenshot({ path: `${EV}Q280K2-forgot--${p[0]}-old.png` });
  // expired
  earlier(who); await api('/auth/v1/recover', { email: who }); const h2 = hashOf(who); sql(`update auth.users set recovery_sent_at=now()-interval '25 hours' where email='${who}'`); await p3.goto('about:blank'); await p3.goto(linkOf(h2, `${APP}/admin/${p}`)); await p3.waitForTimeout(900); say(`link of yesterday (25 h): ${p3.url()} ${await p3.locator('#fpmsg').innerText().catch(() => '-')}`);
  // a coach's link opened here
  earlier(at('coach')); await api('/auth/v1/recover', { email: at('coach') }); await p3.goto('about:blank'); await p3.goto(linkOf(hashOf(at('coach')), `${APP}/admin/${p}`)); await p3.waitForTimeout(1200); say(`coach's own link on the admin page: ${p3.url()} | ${await p3.locator('#fpmsg').innerText()} | new password form ${await p3.locator('#fpn').isVisible()}`); await p3.screenshot({ path: `${EV}Q280K2-forgot--${p[0]}-coach.png` });
  say(`coach's password unchanged: ${(await login(at('coach'))).s}`);
  // pasted link and pasted code of a coach, then the code of an admin
  await page.locator('#fpc').fill('https://evil.example/verify?token=' + 'a'.repeat(56) + '&type=recovery'); await page.locator('#fp2 .btn').click(); await page.waitForTimeout(600); say(`pasted link of another site: ${await msg(page)}; asked: ${calls.at(-1)?.u}`);
  earlier(at('coach')); await api('/auth/v1/recover', { email: at('coach') }); await page.locator('#fpc').fill(linkOf(hashOf(at('coach')))); await page.locator('#fp2 .btn').click(); await page.waitForTimeout(800); say(`coach's link pasted in the admin's form: ${await msg(page)}; new password form ${await page.locator('#fpn').isVisible()}`);
  earlier(who, '1 hour'); sql(`update auth.users set recovery_sent_at=null where email='${who}'`); if (await page.locator('#fpn').isVisible()) say('?'); await page.locator('#fpback').click(); say(`asked anew: ${await ask(page, who)}`); const c4 = codeOf(who); await page.locator('#fpc').fill(c4.slice(0, 3) + ' ' + c4.slice(3)); await page.locator('#fp2 .btn').click(); await page.waitForTimeout(900); say(`right code with a space: form ${await page.locator('#fpn').isVisible()} ${await msg(page)}`);
  for (const f of ['#fpn', '#fpr']) await page.locator(f).fill('fictional-new-11'); await page.locator('#fp3 .btn').click(); await page.waitForTimeout(1500); say(`by code: address ${page.url()}, app ${await page.locator('#app').isVisible()}, new password signs in ${(await login(who, 'fictional-new-11')).s}`);
  say(`console: ${JSON.stringify([...con, ...con2].map(x => x.slice(0, 120)))}; with a key or address: ${[...con, ...con2].some(x => /eyJ|example\.test|access_token/.test(x))}`);
  say(`calls: ${calls.map(c => `${c.m} ${c.u.split('?')[0].replace('/rest/v1/rpc/', '')} ${c.s}`).join(', ').slice(0, 1200)}`); await ctx.close(); await c2.close();
});
test('where a link can lead', async () => {
  for (const to of ['https://evil.example/x', 'http://127.0.0.1:18092/admin/']) { sql(`update auth.users set recovery_sent_at=null where email='${at('c')}'`); await api(`/auth/v1/recover?redirect_to=${encodeURIComponent(to)}`, { email: at('c') }); const r = await fetch(linkOf(hashOf(at('c')), to), { redirect: 'manual' }); say(`link to ${to}: ${r.status} ${(r.headers.get('location') ?? '').replace(/access_token=.*/, 'access_token=...')} (this stack allows every address)`); }
});
