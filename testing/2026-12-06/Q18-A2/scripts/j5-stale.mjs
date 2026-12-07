// Q26 J5: clean two-device stale-save check on a fresh class (2026-12-30 10:00 IST).
import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser();
const A = await session(b, 'qa-q26-r1-coach@example.test');
const p = A.page; const f = (l, v) => p.getByLabel(l, { exact: true }).fill(v);
await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor();
await f('Start date (YYYY-MM-DD)', '2026-12-30'); await f('Start time (HH:MM, 24 hour)', '10:00'); await f('End time (HH:MM, 24 hour)', '11:00');
await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4000);
const B = await session(b, 'qa-q26-r1-coach@example.test'); const q = B.page;
const L = 'Attendance for Clay Saturday Q26 at 10:00';
async function openCls(S) { await toClasses(S.page); await S.page.getByRole('button', { name: 'Jump to a date' }).click(); await S.page.getByLabel('Class date (YYYY-MM-DD)').fill('2026-12-30'); await S.page.getByRole('button', { name: 'Show date' }).click(); await S.page.waitForTimeout(2500); await S.page.getByRole('button', { name: L }).click(); await S.page.getByText(/marked/).first().waitFor(); await S.page.waitForTimeout(1500); }
for (const S of [A, B]) { S.resp = []; S.page.on('response', async r => { if (/save_class_attendance/.test(r.url())) S.resp.push(r.status() + ' ' + (await r.text().catch(() => '')).slice(0, 200)); }); }
await openCls(A); await openCls(B);
for (const n of ['Aarav', 'Kiara', 'Ria']) await p.getByRole('radio', { name: `${n} Test: present` }).click();
await shot(p, 'core-classes-attendance-X-031--01-device-a-marked');
for (const n of ['Aarav', 'Kiara', 'Ria']) await q.getByRole('radio', { name: `${n} Test: absent` }).click();
await q.getByRole('button', { name: 'Save attendance to class' }).click();
await q.getByText(/Attendance saved|could not|stale|changed/i).first().waitFor({ timeout: 30000 }).catch(() => {});
console.log('B result', (await text(q)).split('\n').slice(0, 3).join(' | '), B.resp);
await shot(q, 'core-classes-attendance-X-031--02-device-b-saved');
await p.getByRole('button', { name: 'Save attendance to class' }).click();
const t0 = Date.now();
await p.getByText(/Attendance saved|could not|another device|changed|stale|Review/i).first().waitFor({ timeout: 40000 }).catch(() => {});
console.log('A result after', Date.now() - t0, 'ms:', (await text(p)).split('\n').slice(0, 4).join(' | '), A.resp);
await shot(p, 'core-classes-attendance-X-031--03-device-a-stale-save');
const C = await session(b, 'qa-q26-r1-coach@example.test'); await openCls(C);
console.log('SERVER TRUTH', await C.page.getByRole('radio', { checked: true }).evaluateAll(es => es.map(e => e.getAttribute('aria-label'))));
await shot(C.page, 'core-classes-attendance-X-031--04-server-truth');
await b.close();
