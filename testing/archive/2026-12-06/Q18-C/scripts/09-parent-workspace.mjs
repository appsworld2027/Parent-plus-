// Q21: parent A workspace writes (moment with probe/non-English text, boundary, to-do, plan), double submit,
// offline recovery for message and signal, axe/target re-checks (QA-DEF-503/504/509), and a 1280x800 tour.
import { open, snap, BASE, save } from './lib.mjs';
import { login, dump } from './common.mjs';
import fs from 'node:fs';
const axeSrc = fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js', 'utf8');
const notes = [], T = {};
const step = async (name, page, fn) => { try { const t0 = Date.now(); await fn(); T[name] = Date.now() - t0; } catch (e) { notes.push(`${name} ERR ${String(e).slice(0, 220)}`); await snap(page, 'Q21-ws', `99-${name}`).catch(() => {}); await page.keyboard.press('Escape').catch(() => {}); const c = page.getByRole('button', { name: 'Close Parent form', exact: true }); if (await c.count()) await c.click().catch(() => {}); } };
const body = async page => await page.locator('body').innerText();
async function axe(page, label) {
  await page.addScriptTag({ content: axeSrc });
  const r = await page.evaluate(async () => { const res = await axe.run(document, { runOnly: { type: 'rule', values: ['aria-required-children', 'label-content-name-mismatch', 'target-size'] }, rules: { 'label-content-name-mismatch': { enabled: true } } }); return res.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes.slice(0, 3).map(x => x.target.join(' ') + ' :: ' + (x.html || '').slice(0, 120)) })); });
  const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],[role=tab],[role=checkbox],[role=radio],button,a,input,select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24); }).map(e => `${e.getAttribute('aria-label') || e.innerText || e.tagName}`.slice(0, 40) + ` ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
  const tablists = await page.evaluate(() => [...document.querySelectorAll('[role=tablist]')].map(t => [...t.children].map(c => c.getAttribute('role') || c.tagName).join(',')));
  notes.push(`${label} axe: ${JSON.stringify(r)} | small targets(${small.length}): ${small.slice(0, 8).join('; ')} | tablist children: ${JSON.stringify(tablists)}`);
  return { r, small, tablists };
}
const { browser, ctx, page, diag } = await open();
await step('signin', page, async () => { await login(page, BASE, 'parentA'); await page.waitForTimeout(5000); });
await step('axe-home-390', page, async () => { await axe(page, 'Home 390'); await snap(page, 'QA-DEF-503', '01-home-390'); });
await step('moment', page, async () => {
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Save a family memory', exact: true }).click();
  await page.getByRole('button', { name: 'Save family record', exact: true }).click(); await page.waitForTimeout(1000);
  notes.push('empty moment: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200));
  await snap(page, 'core-parent-workspace-X-003', '01-empty-moment');
  const probe = '<img src=x onerror=alert(1)> मीरा ने कटोरा बनाया 🎨 \' OR 1=1 -- Q21 moment';
  await page.getByLabel('Family moment', { exact: true }).fill('x'.repeat(4001));
  notes.push('moment maxlength after 4001: ' + (await page.getByLabel('Family moment', { exact: true }).inputValue()).length);
  await page.getByLabel('Family moment', { exact: true }).fill('  ' + probe + '  ');
  await page.getByLabel('Together minutes', { exact: true }).fill('20');
  let dialogs = 0; page.on('dialog', d => { dialogs++; d.dismiss(); });
  await page.getByRole('button', { name: 'Save family record', exact: true }).dblclick();
  await page.waitForTimeout(4000);
  await page.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await page.waitForTimeout(1500);
  const b = await body(page); notes.push(`moment copies on Week: ${b.split('Q21 moment').length - 1}; script dialogs: ${dialogs}; trimmed: ${!b.includes('  <img')}`);
  await snap(page, 'core-parent-workspace-X-006', '01-probe-moment-week');
  await page.reload(); await page.waitForTimeout(5000); await page.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await page.waitForTimeout(1500);
  notes.push('after reload moment copies: ' + ((await body(page)).split('Q21 moment').length - 1));
  await snap(page, 'core-parent-workspace-X-005', '01-moment-after-reload');
});
await step('todo-plan', page, async () => {
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Add a reminder', exact: true }).click();
  await page.getByLabel('Reminder', { exact: true }).fill('Q21 pack clay apron');
  await page.getByRole('button', { name: 'Save family record', exact: true }).click(); await page.waitForTimeout(3000);
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Add a family plan', exact: true }).click();
  await page.getByLabel('Family plan title', { exact: true }).fill('Q21 museum visit');
  await page.getByLabel('Family plan date', { exact: true }).fill('2026-12-07');
  await page.getByLabel('Family plan start time', { exact: true }).fill('10:00');
  await page.getByLabel('Family plan end time', { exact: true }).fill('09:00');
  await page.getByRole('button', { name: 'Save family record', exact: true }).click(); await page.waitForTimeout(2500);
  notes.push('plan end before start: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200));
  await snap(page, 'core-parent-workspace-X-004', '01-plan-end-before-start');
  await page.getByLabel('Family plan end time', { exact: true }).fill('12:00');
  await page.getByRole('button', { name: 'Save family record', exact: true }).click(); await page.waitForTimeout(3500);
  await page.getByRole('tab', { name: 'Parent Home', exact: true }).click(); await page.waitForTimeout(1500);
  const b = await body(page); notes.push(`home shows todo=${b.includes('Q21 pack clay apron')} plan=${b.includes('Q21 museum visit')} metrics=${(b.match(/Together mins\n\d+|Open to-dos\n\d+|Moments\n\d+/g) || []).join(',').replace(/\n/g, ' ')}`);
  await snap(page, 'core-parent-workspace-X-002', '01-home-with-records');
});
await step('offline-message', page, async () => {
  const box = page.getByLabel('Message', { exact: true }).first();
  await box.scrollIntoViewIfNeeded(); await box.fill('Q21 offline attempt');
  await ctx.setOffline(true);
  await page.getByRole('button', { name: 'Send message', exact: true }).first().click(); await page.waitForTimeout(4000);
  notes.push(`offline send: kept text=${(await box.inputValue()) === 'Q21 offline attempt'} alerts=${(await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 250)}`);
  await snap(page, 'p-messages-SC-009', '01-offline-send');
  await ctx.setOffline(false); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Send message', exact: true }).first().click(); await page.waitForTimeout(4000);
  notes.push('retry copies: ' + ((await body(page)).split('Q21 offline attempt').length - 1) + ' box now="' + (await box.inputValue()) + '"');
  await snap(page, 'p-messages-SC-009', '02-retry-online');
});
await step('offline-signal', page, async () => {
  await ctx.setOffline(true);
  const b = page.getByRole('button', { name: 'Running late', exact: true }).nth(1);
  await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(4000);
  notes.push(`offline signal: alerts=${(await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200)} sentLine=${((await body(page)).match(/[^\n]*sent to coach at[^\n]*/) || ['none'])[0]}`);
  await snap(page, 'p-quick-signals-SC-009', '01-offline');
  await ctx.setOffline(false); await page.waitForTimeout(1000);
  await b.click(); await page.waitForTimeout(3500);
  notes.push('signal retry: ' + ((await body(page)).match(/[^\n]*sent to coach at[^\n]*/g) || ['none']).join(' | '));
  await snap(page, 'p-quick-signals-SC-009', '02-retry');
});
await step('offline-reaction', page, async () => {
  await ctx.setOffline(true);
  const h = page.getByRole('button', { name: /^Helpful/ }).first(); await h.scrollIntoViewIfNeeded(); await h.click(); await page.waitForTimeout(3500);
  notes.push(`offline reaction: alerts=${(await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200)} line=${((await body(page)).match(/[^\n]*· sent to coach\n?/) || ['none'])[0]}`);
  await snap(page, 'p-reactions-SC-006', '01-offline');
  await ctx.setOffline(false); await page.waitForTimeout(1000); await h.click(); await page.waitForTimeout(3500);
  notes.push('reaction retry: ' + ((await body(page)).match(/(Thank you|Helpful|We will try this) · sent to coach/) || ['none'])[0]);
  await snap(page, 'p-reactions-SC-006', '02-retry');
});
await step('load-failure', page, async () => {
  await page.route('**/rest/v1/rpc/get_parent_today_signals', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}' }));
  await page.route('**/rest/v1/rpc/get_parent_attendance_sessions', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}' }));
  await page.route('**/rest/v1/family_messages?**', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}' }));
  await page.route('**/rest/v1/parent_feedback_feed?**', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}' }));
  await page.reload(); await page.waitForTimeout(7000);
  fs.writeFileSync(new URL('../home-text-parentA-forced-failures.txt', import.meta.url), await body(page));
  notes.push('forced failures alerts: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 600));
  await snap(page, 'p-attendance-X-008', '01-forced-failure-top');
  await page.mouse.wheel(0, 1500); await page.waitForTimeout(400); await snap(page, 'p-quick-signals-QS-13', '01-forced-failure');
  await page.mouse.wheel(0, 1500); await page.waitForTimeout(400); await snap(page, 'p-reactions-X-013', '01-forced-feed-failure');
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  const rt = page.getByRole('button', { name: 'Retry today’s classes', exact: true }); if (await rt.count()) { await rt.click(); await page.waitForTimeout(3000); notes.push('after retry classes buttons: ' + await page.getByRole('button', { name: 'Running late', exact: true }).count()); }
});
// desktop tour
await page.setViewportSize({ width: 1280, height: 800 });
await step('desktop', page, async () => {
  await page.reload(); await page.waitForTimeout(6000);
  for (const t of ['Home', 'Week', 'Together', 'Explore']) {
    const tab = page.getByRole('tab', { name: 'Parent ' + t, exact: true });
    const r = await tab.evaluate(el => { const b = el.getBoundingClientRect(); const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return `${Math.round(b.top)}..${Math.round(b.bottom)} hit=${el.contains(top)}`; });
    notes.push(`1280 tab ${t}: ${r}`);
    try { await tab.click({ timeout: 5000 }); } catch { notes.push(`1280 tab ${t} not clickable`); }
    await page.waitForTimeout(1200); await snap(page, 'Q21-parentA-1280', `0${['Home', 'Week', 'Together', 'Explore'].indexOf(t) + 1}-${t.toLowerCase()}`);
  }
  await axe(page, 'Explore 1280');
});
save('diag-09-workspace.json', { T, notes, diag });
console.log(T); for (const n of notes) console.log('-', n);
await browser.close();
