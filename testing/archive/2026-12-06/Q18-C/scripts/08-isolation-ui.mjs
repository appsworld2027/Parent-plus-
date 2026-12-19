// Q21 FAMILY ISOLATION (UI layer): parent A tries direct navigation, reload, back after sign-out, a tampered feedback
// journey pointing at B's child, and request tampering (A's own app asks for B's child / link). Records evidence.
import { open, snap, BASE, save } from './lib.mjs';
import { login, dump } from './common.mjs';
import fs from 'node:fs';
const dir = new URL('..', import.meta.url).pathname;
const B = JSON.parse(fs.readFileSync(dir + 'isolation-api.json', 'utf8')).B_ids;
const notes = [];
const leak = async (page, where) => { const b = await page.locator('body').innerText(); const l = /Kabir|parentB|Q21 fictional note: Kabir/.test(b); notes.push(`${where}: B data visible=${l}`); return l; };
const { browser, ctx, page, diag } = await open();
try {
  await login(page, BASE, 'parentA'); await page.waitForTimeout(4000);
  // 1 direct navigation with B ids in URL / query
  for (const [i, u] of [`/parent?child=${B.child}`, `/parent/${B.child}`, `/parent?handoff=${B.handoff}&student=${B.student}`, `/parent?link=${B.link}`, `/coach/students/${B.student}`].entries()) {
    await page.goto(BASE + u); await page.waitForTimeout(5000);
    if (await page.getByLabel('Email address', { exact: true }).count()) notes.push(`${u}: asked to sign in`);
    await leak(page, 'direct ' + u); await snap(page, 'core-parent-workspace-X-009', `0${i + 1}-direct-nav`);
  }
  // 2 tampered feedback journey in sessionStorage pointing at B's student/handoff
  await page.goto(BASE + '/parent'); await page.waitForTimeout(3000);
  await page.evaluate(([s, h]) => { sessionStorage.setItem('parentplus.feedback-journey.v1', JSON.stringify({ student: s, handoff: h, observation: h, at: Date.now() })); }, [B.student, B.handoff]);
  await page.reload(); await page.waitForTimeout(6000); await leak(page, 'tampered journey'); await snap(page, 'core-parent-identity-X-013', '02-tampered-journey');
  // 3 request tampering: rewrite A's own attendance and message reads to B ids
  await page.route('**/rest/v1/rpc/get_parent_attendance_sessions', async r => { const b = JSON.parse(r.request().postData() || '{}'); b.target_child = B.child; await r.continue({ postData: JSON.stringify(b) }); });
  await page.route('**/rest/v1/family_messages?**', async r => { await r.continue({ url: r.request().url().replace(/link_id=eq\.[0-9a-f-]{36}/, 'link_id=eq.' + B.link) }); });
  await page.reload(); await page.waitForTimeout(7000);
  await leak(page, 'tampered requests'); 
  notes.push('attendance text after tamper: ' + ((await page.locator('body').innerText()).match(/Class attendance[\s\S]{0,300}/) || [''])[0].replace(/\n/g, ' | ').slice(0, 300));
  notes.push('messages text after tamper: ' + ((await page.locator('body').innerText()).match(/Messages with[\s\S]{0,250}/) || [''])[0].replace(/\n/g, ' | ').slice(0, 250));
  await snap(page, 'p-attendance-X-005', '01-tampered-child-request');
  await page.unroute('**/rest/v1/rpc/get_parent_attendance_sessions'); await page.unroute('**/rest/v1/family_messages?**');
  // 4 parent account on the coach address
  await page.goto(BASE + '/'); await page.waitForTimeout(6000);
  notes.push('parent on coach address: ' + (await page.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '));
  await leak(page, 'coach address as parent'); await snap(page, 'core-parent-identity-X-013', '03-parent-on-coach-address');
  // 5 sign out then back + reload
  await page.goto(BASE + '/parent'); await page.waitForTimeout(5000);
  await page.getByRole('button', { name: 'My family setup', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await page.waitForTimeout(1500);
  const confirm = page.getByRole('button', { name: /^Sign out$/ }); if (await confirm.count() && !(await page.getByLabel('Email address', { exact: true }).count())) await confirm.last().click();
  await page.getByLabel('Email address', { exact: true }).waitFor({ timeout: 20000 });
  await snap(page, 'core-parent-workspace-X-007', '01-signed-out');
  await page.goBack(); await page.waitForTimeout(4000); notes.push('back after sign-out shows sign-in: ' + !!(await page.getByLabel('Email address', { exact: true }).count())); await leak(page, 'back after sign-out');
  await snap(page, 'core-parent-workspace-X-007', '02-back');
  await page.reload(); await page.waitForTimeout(4000); notes.push('reload after sign-out shows sign-in: ' + !!(await page.getByLabel('Email address', { exact: true }).count()));
  const own = /Mira Test|Q21 fictional note: Mira/.test(await page.locator('body').innerText()); notes.push('own data visible after sign-out: ' + own);
  await snap(page, 'core-parent-workspace-X-007', '03-reload');
  notes.push('sessionStorage keys after sign-out: ' + await page.evaluate(() => Object.keys(sessionStorage).join(',')));
  notes.push('localStorage keys after sign-out: ' + await page.evaluate(() => Object.keys(localStorage).join(',')));
} catch (e) { notes.push('ERR ' + String(e).slice(0, 300)); await dump(page, 'fail'); }
save('isolation-ui.json', { notes, diag });
console.log(notes);
await browser.close();
