// Q26 J2: S-19 offline save keeps draft; two tabs (two devices) saving the same class attendance.
import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser();
const A = await session(b, 'qa-q26-r1-coach@example.test'); const B = await session(b, 'qa-q26-r1-coach@example.test');
const cls = 'Attendance for Clay Saturday Q26 at 18:00';
for (const S of [A, B]) { await toClasses(S.page); await S.page.getByRole('button', { name: cls }).click(); await S.page.getByText(/marked/).first().waitFor(); await S.page.waitForTimeout(1500); }
const p = A.page;
// S-19 offline on device A
for (const n of ['Aarav', 'Kiara', 'Ria']) await p.getByRole('radio', { name: `${n} Test: present` }).click();
await p.waitForTimeout(800);
await A.ctx.setOffline(true); const w0 = A.log.writes.length;
await p.getByRole('button', { name: 'Save attendance to class' }).click();
const t0 = Date.now(); let off = '';
for (let i = 0; i < 20; i++) { await p.waitForTimeout(1000); off = await text(p); if (/offline|Not saved/i.test(off)) break; }
console.log('OFFLINE msg after ms', Date.now() - t0, (off.match(/[^\n]*(offline|Not saved|draft|saved)[^\n]*/gi) || []).slice(0, 6));
await shot(p, 'core-classes-attendance-X-020--01-offline-save');
console.log('OFFLINE writes sent', A.log.writes.slice(w0));
await p.reload().catch(() => {}); await p.waitForTimeout(3000); await shot(p, 'core-classes-attendance-X-020--02-offline-reload');
console.log('AFTER OFFLINE RELOAD', (await text(p)).slice(0, 300).replace(/\n/g, ' | '));
await A.ctx.setOffline(false); await p.waitForTimeout(500);
await p.reload(); await p.waitForTimeout(6000);
const w1 = A.log.writes.length;
// re-navigate
try { await toClasses(p); await p.getByRole('button', { name: cls }).click(); await p.getByText(/marked/).first().waitFor(); } catch (e) { console.log('renav after online failed', String(e).split('\n')[0]); }
await p.waitForTimeout(3000);
const back = await text(p); console.log('ONLINE AGAIN', (back.match(/[^\n]*(draft|marked|saved|review)[^\n]*/gi) || []).slice(0, 6), 'silent writes', A.log.writes.slice(w1).filter(x => /attendance/.test(x)));
await shot(p, 'core-classes-attendance-X-020--03-back-online-draft');
// Device B saves first: all absent
const q = B.page; for (const n of ['Aarav', 'Kiara', 'Ria']) await q.getByRole('radio', { name: `${n} Test: absent` }).click();
await q.getByRole('button', { name: 'Save attendance to class' }).click(); await q.waitForTimeout(4000);
console.log('DEVICE B save', (await text(q)).split('\n').slice(0, 3).join(' | '), B.log.writes.filter(x => /attendance/.test(x)));
await shot(q, 'attendance-correction-X-030--01-device-b-saved');
// Device A now saves its (present) draft
const w2 = A.log.writes.length;
const saveA = p.getByRole('button', { name: 'Save attendance to class' });
if (await saveA.isEnabled()) { await saveA.click(); await p.waitForTimeout(5000); }
const ta = await text(p);
console.log('DEVICE A stale save', ta.split('\n').slice(0, 4).join(' | '), A.log.writes.slice(w2));
await shot(p, 'attendance-correction-X-030--02-device-a-stale');
// reopen fresh to see server truth
const C = await session(b, 'qa-q26-r1-coach@example.test'); await toClasses(C.page); await C.page.getByRole('button', { name: cls }).click(); await C.page.getByText(/marked/).first().waitFor(); await C.page.waitForTimeout(2000);
const checked = await C.page.getByRole('radio', { checked: true }).evaluateAll(es => es.map(e => e.getAttribute('aria-label')));
console.log('SERVER TRUTH', checked); await shot(C.page, 'attendance-correction-X-030--03-server-truth');
console.log('LOGS', JSON.stringify({ A: A.log.failed.slice(0, 6), B: B.log.failed.slice(0, 4), consoleA: A.log.console.slice(0, 4) }));
await b.close();
