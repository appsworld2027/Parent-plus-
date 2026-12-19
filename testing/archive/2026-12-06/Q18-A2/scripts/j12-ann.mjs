import { browser, session, shot, text } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
async function step(name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(p, 'Q26-' + name + '--fail'); console.log((await text(p)).slice(0, 1500).replace(/\n/g, ' | ')); } }
const msg = async () => { const t = await text(p); const i = t.indexOf('Announce to a batch'); return t.slice(0, 160).replace(/\n/g, ' | ') + ' ### ' + t.slice(i, i + 600).replace(/\n/g, ' | '); };
await step('announce', async () => {
  await p.getByText('☰').first().click(); await p.waitForTimeout(1200); await p.getByText('Messages and announcements').click(); await p.waitForTimeout(3000);
  const box = p.getByLabel('Announcement message'); const post = p.getByRole('button', { name: 'Post announcement' });
  for (const [label, v] of [['empty', ''], ['501', 'a'.repeat(501)], ['template', 'Class moved to {time} this week'], ['spaces', '   ']]) { await box.fill(v); const n = A.log.writes.length; if (await post.isEnabled()) await post.click(); await p.waitForTimeout(2000); console.log('ANN', label, 'enabled?', await post.isEnabled(), 'writes', A.log.writes.slice(n), await msg()); await shot(p, 'class-announcements-X-004--' + label); }
  await box.fill('Bring an apron on Saturday. Q26 test notice.'); let n = A.log.writes.length; await post.dblclick(); await p.waitForTimeout(5000);
  console.log('ANN send dbl writes', A.log.writes.slice(n), await msg()); await shot(p, 'class-announcements-V4-S-39--01-double-click-send');
  await box.fill('Bring an apron on Saturday. Q26 test notice.'); n = A.log.writes.length; if (await post.isEnabled()) await post.click(); await p.waitForTimeout(5000);
  console.log('ANN resend writes', A.log.writes.slice(n), await msg()); await shot(p, 'class-announcements-V4-S-39--02-resend-same-text');
  await A.ctx.setOffline(true); await box.fill('Offline Q26 notice'); n = A.log.writes.length; if (await post.isEnabled()) await post.click(); await p.waitForTimeout(3000); await A.ctx.setOffline(false);
  console.log('ANN offline', A.log.writes.slice(n), await msg()); await shot(p, 'class-announcements-X-010--01-offline');
});
await step('batches', async () => {
  await p.getByRole('tab', { name: 'Students' }).click(); await p.waitForTimeout(2500); await p.getByRole('button', { name: 'Batches' }).last().click(); await p.waitForTimeout(3000);
  let t = await text(p); console.log('BATCHES', t.slice(0, 1500).replace(/\n/g, ' | '));
  const open = p.getByRole('button', { name: /Clay Saturday Q26/ }).first(); if (await open.count()) { await open.click(); await p.waitForTimeout(3000); }
  t = await text(p); const i = t.search(/Make-up/i); console.log('MK', i, t.slice(Math.max(0, i - 50), i + 1500).replace(/\n/g, ' | ')); await shot(p, 'makeup-classes-V4-S-35--01-makeups');
});
console.log('FAILED', JSON.stringify(A.log.failed.slice(0, 6)));
await b.close();
