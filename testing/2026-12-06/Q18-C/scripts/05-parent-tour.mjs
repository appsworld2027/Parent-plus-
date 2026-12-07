// Q21: real-backend parent tour (every tab, reactions, quick signal, message reply, banner, settings) with network capture.
import { open, snap, BASE, save } from './lib.mjs';
import { dump, login } from './common.mjs';
import fs from 'node:fs';
const who = process.argv[2], child = process.argv[3], other = process.argv[4], width = +(process.argv[5] || 390), height = +(process.argv[6] || 844);
const tag = `Q21-${who}-${width}`;
const { browser, page, diag } = await open({ width, height });
const notes = [], T = {}, captured = [];
let token = null;
page.on('request', r => { const a = r.headers()['authorization']; if (a && r.url().includes('supabase.co/rest') && a.length > 100) token = a; });
page.on('response', async r => {
  const u = r.url(); if (!u.includes('supabase.co/rest') && !u.includes('supabase.co/functions')) return;
  let body = ''; try { body = (await r.text()).slice(0, 3000); } catch {}
  captured.push({ m: r.request().method(), u: u.replace(/^https:\/\/[^/]+/, ''), s: r.status(), post: (r.request().postData() || '').slice(0, 500), body });
});
const step = async (name, fn) => { try { const t0 = Date.now(); await fn(); T[name] = Date.now() - t0; } catch (e) { notes.push(`${name} ERR ${String(e).slice(0, 220)}`); } };
const text = async () => await page.locator('body').innerText();
await step('signin', async () => { await login(page, BASE, who); });
await page.waitForTimeout(6000);
await step('home', async () => {
  await snap(page, tag, '01-home-top');
  const b = await text();
  notes.push('home has own note: ' + b.includes(`Q21 fictional note: ${child}`));
  notes.push('home has OTHER child name/note: ' + (b.includes(other)));
  notes.push('home has attendance section: ' + /Attendance class date|attendance/i.test(b));
  notes.push('banner: ' + ((b.match(/\d+ new updates? from your coach/) || [''])[0]));
  notes.push('signals: ' + (b.includes('Running late') ? 'buttons shown' : b.includes('No class today') ? 'No class today' : 'none'));
  notes.push('messages: ' + (b.includes('Messages with') ? 'thread' : 'none') + ' coachmsg=' + b.includes(`Q21 fictional coach message for ${child}`));
  fs.writeFileSync(new URL(`../home-text-${who}-${width}.txt`, import.meta.url), b);
  await page.mouse.wheel(0, 900); await page.waitForTimeout(500); await snap(page, tag, '02-home-mid');
  await page.mouse.wheel(0, 900); await page.waitForTimeout(500); await snap(page, tag, '03-home-lower');
  await page.mouse.wheel(0, 1200); await page.waitForTimeout(500); await snap(page, tag, '04-home-bottom');
});
if (width === 390) {
  await step('banner-mark-read', async () => {
    const mr = page.getByRole('button', { name: 'Mark as read', exact: true });
    if (await mr.count()) { await mr.first().scrollIntoViewIfNeeded(); await snap(page, 'p-notification-badge-SC-002', `01-banner-${who}`); await mr.first().click(); await page.waitForTimeout(2500); notes.push('after mark read banner count=' + await page.getByRole('button', { name: 'Mark as read', exact: true }).count()); await page.reload(); await login(page, BASE, who).catch(() => {}); await page.waitForTimeout(5000); notes.push('after reload banner count=' + await page.getByRole('button', { name: 'Mark as read', exact: true }).count()); await snap(page, 'p-notification-badge-SC-002', `02-after-reload-${who}`); }
    else notes.push('no Mark as read button');
  });
  await step('reaction', async () => {
    const btn = page.getByRole('button', { name: /Thank you/ }).first();
    await btn.scrollIntoViewIfNeeded(); await snap(page, 'p-reactions-SC-001', `01-reactions-${who}`);
    await btn.dblclick(); await page.waitForTimeout(3500);
    notes.push('after reaction: ' + ((await text()).match(/[^\n]*(sent to coach|Reaction|reaction)[^\n]*/g) || []).slice(0, 4).join(' | '));
    await snap(page, 'p-reactions-SC-002', `01-reacted-${who}`);
  });
  await step('signal', async () => {
    const b = page.getByRole('button', { name: 'Running late', exact: true });
    if (await b.count()) { await b.first().scrollIntoViewIfNeeded(); await snap(page, 'p-quick-signals-SC-001', `01-buttons-${who}`); await b.first().click(); await page.waitForTimeout(3000); notes.push('after signal: ' + ((await text()).match(/[^\n]*sent to coach[^\n]*/) || ['?'])[0]); await snap(page, 'p-quick-signals-SC-003', `01-sent-${who}`); }
    else { notes.push('no signal buttons'); }
  });
  await step('message', async () => {
    const box = page.getByLabel('Message', { exact: true });
    await box.first().scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Send message', exact: true }).first().click(); await page.waitForTimeout(800);
    notes.push('blank send alert: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200));
    await box.first().fill('<script>alert(1)</script> Q21 reply from ' + who + " ' OR 1=1 --");
    await page.getByRole('button', { name: 'Send message', exact: true }).first().dblclick();
    await page.waitForTimeout(4000);
    notes.push('reply copies shown: ' + ((await text()).split('Q21 reply from ' + who).length - 1));
    await snap(page, 'p-messages-SC-012', `01-thread-${who}`);
  });
}
for (const t of ['Week', 'Together', 'Explore']) await step('tab-' + t, async () => {
  await page.getByRole('tab', { name: 'Parent ' + t, exact: true }).click(); await page.waitForTimeout(1500);
  await page.evaluate(() => scrollTo(0, 0)); await snap(page, tag, `05-${t.toLowerCase()}`);
  const b = await text(); if (b.includes(other)) notes.push(`${t} shows other child!`);
  fs.writeFileSync(new URL(`../tab-${t}-${who}-${width}.txt`, import.meta.url), b);
});
await step('settings', async () => {
  await page.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await page.getByRole('button', { name: 'My family setup', exact: true }).click(); await page.waitForTimeout(1200);
  await snap(page, tag, '06-family-setup');
  fs.writeFileSync(new URL(`../settings-${who}-${width}.txt`, import.meta.url), await text());
  await page.getByRole('button', { name: 'Close Parent form', exact: true }).click();
});
save(`net-${who}-${width}.json`, { token_present: !!token, captured });
if (token) fs.writeFileSync(new URL(`../.token-${who}`, import.meta.url), token);
save(`diag-05-${who}-${width}.json`, { T, notes, diag });
console.log(T, notes);
await browser.close();
