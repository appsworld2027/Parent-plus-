import { shot, text, toClasses, jump, buttons, step, BASE } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs?v=2';
export default async function ({ signIn, newPage }) {
  const A = await signIn(); const p = A.page;
  const T = async (re, pg = p) => JSON.stringify(((await text(pg)).match(re) || []).slice(0, 8));
  await step(p, 'sched-503-long', async () => {
    await p.route('**/rest/v1/class_sessions*', r => r.fulfill({ status: 503, body: '{"message":"forced"}' }));
    await p.getByRole('tab', { name: 'Schedule' }).click();
    for (const s of [3, 10, 25]) { await p.waitForTimeout(s === 3 ? 3000 : (s === 10 ? 7000 : 15000)); console.log('SCHED503 t=' + s, await T(/[^\n]*(could not|Retry|try again|Reference|No classes|Loading|reconnect)[^\n]*/gi)); await shot(p, 'schedule-changes-X-013--0' + (s === 3 ? 3 : s === 10 ? 4 : 5) + '-classes-503-t' + s + 's'); }
    await p.unroute('**/rest/v1/class_sessions*');
  });
  await step(p, 'att-503-long', async () => {
    await p.goto(BASE); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 });
    await jump(p, '2026-12-06');
    await p.route('**/rest/v1/attendance?*', r => r.fulfill({ status: 503, body: '{"message":"forced"}' }));
    await p.getByRole('button', { name: 'Attendance for Clay Q39 at 12:00' }).click();
    await p.waitForTimeout(20000); console.log('ATT503 t=20', await T(/[^\n]*(could not|Retry|try again|Reference|marked|Please wait)[^\n]*/gi), 'radios', await p.getByRole('radio').count());
    await shot(p, 'excused-attendance-X-013--02-attendance-503-t20s'); await p.unroute('**/rest/v1/attendance?*');
    await p.waitForTimeout(10000); const t2 = await text(p);
    console.log('ATT after unroute t=30', JSON.stringify((t2.match(/[^\n]*(could not|Retry|Reference|marked|Please wait|Class attendance)[^\n]*/gi) || []).slice(0, 8)), 'radios', await p.getByRole('radio').count(), 'radioDisabled', await p.getByRole('radio').first().getAttribute('aria-disabled').catch(() => 'n/a'));
    await shot(p, 'excused-attendance-X-013--03-after-recovery-t30s');
    const r = p.getByRole('radio', { name: 'Aarav Test: present' }); if (await r.count()) { await r.click({ timeout: 5000 }).then(() => console.log('RADIO CLICK OK')).catch(e => console.log('RADIO CLICK BLOCKED', String(e).split('\n')[0].slice(0, 100))); }
    console.log('ATT busy msg', JSON.stringify(((await text(p)).match(/[^\n]*Please wait[^\n]*/g) || []).slice(0, 2))); await shot(p, 'excused-attendance-X-013--04-click-after-recovery');
  });
  await step(p, 'y2100', async () => {
    await p.goto(BASE); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 });
    for (const d of ['2100-12-31', '2000-01-01', '2028-02-29']) { await jump(p, d); console.log('JUMP', d, await T(/[^\n]*(Clay Q39|could not|Reference|16:30)[^\n]*/g)); await shot(p, 'core-classes-attendance-X-005--list-' + d); }
  });
  await step(p, 'announce', async () => {
    await p.goto(BASE); await p.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(3000);
    const card = p.getByText('Announce to a batch'); console.log('ANN card', await card.count());
    await card.first().scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(800);
    console.log('ANN text', await T(/[^\n]*(connected guardian|children have no|Announce)[^\n]*/g)); await shot(p, 'class-announcements-X-020--01-audience-before-post');
    const box = p.getByLabel('Announcement message'); const post = p.getByRole('button', { name: 'Post announcement' });
    await box.fill('  Hello families, bring an apron (fictional Q39)  '); let w = A.log.writes.length; await post.click(); await p.waitForTimeout(3500);
    console.log('ANN post spaces', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(Posted|Could not|already)[^\n]*/g), 'box', JSON.stringify(await box.inputValue())); await shot(p, 'class-announcements-X-005--01-trimmed-posted');
    await box.fill('आरव शर्मा की कक्षा कल है (fictional)'); w = A.log.writes.length; await post.dblclick(); await p.waitForTimeout(3500);
    console.log('ANN unicode dbl', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(Posted|Could not|already)[^\n]*/g)); await shot(p, 'class-announcements-X-005--02-unicode-posted');
    await box.fill('Lost response test Q39 (fictional)');
    await p.route('**/rpc/post_batch_announcement', async r => { await r.fetch(); await r.abort('failed'); });
    w = A.log.writes.length; await post.click(); await p.waitForTimeout(3500);
    console.log('ANN lost', await T(/[^\n]*(Posted|Could not|already)[^\n]*/g), 'box', JSON.stringify(await box.inputValue())); await shot(p, 'class-announcements-X-015--01-lost-response');
    await p.unroute('**/rpc/post_batch_announcement'); await post.click(); await p.waitForTimeout(3500);
    console.log('ANN lost retry', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(Posted|Could not|already)[^\n]*/g), JSON.stringify(A.log.failed.slice(-3))); await shot(p, 'class-announcements-X-015--02-retry');
    await A.ctx.setOffline(true); await box.fill('Offline test Q39 (fictional)'); await post.click(); await p.waitForTimeout(3000);
    console.log('ANN offline', await T(/[^\n]*(Posted|Could not|offline|already)[^\n]*/gi)); await A.ctx.setOffline(false);
    // two tabs same text
    const B = await signIn(); const q = B.page; await q.getByText('Announce to a batch').first().waitFor({ timeout: 30000 }).catch(() => {});
    await box.fill('Two tab test Q39 (fictional)'); await q.getByLabel('Announcement message').fill('Two tab test Q39 (fictional)');
    await Promise.all([post.click(), q.getByRole('button', { name: 'Post announcement' }).click()]); await p.waitForTimeout(4000);
    console.log('ANN 2tab A', await T(/[^\n]*(Posted|Could not|already)[^\n]*/g), 'B', await T(/[^\n]*(Posted|Could not|already)[^\n]*/g, q));
    await shot(p, 'class-announcements-X-013--01-tab-a'); await shot(q, 'class-announcements-X-013--02-tab-b'); await B.ctx.close();
    // batches load failure for the announce card
    await p.route(/rest\/v1\/batches\?select=id%2Cname/, r => r.fulfill({ status: 503, body: '{}' }));
    await p.reload(); await p.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(8000);
    console.log('ANN 503 card', await p.getByText('Announce to a batch').count(), await T(/[^\n]*(could not|Retry|Reference|Announce)[^\n]*/gi)); await shot(p, 'class-announcements-X-017--01-batches-503');
    await p.unroute(/rest\/v1\/batches\?select=id%2Cname/);
  });
  await step(p, 'signed-out-url', async () => {
    const s = await newPage(); for (const path of ['/schedule', '/classes', '/post', '/(coach)/schedule']) { await s.page.goto(BASE + path); await s.page.waitForTimeout(3500); console.log('SIGNEDOUT', path, (await text(s.page)).slice(0, 160).replace(/\n/g, ' | '), 'writes', JSON.stringify(s.log.writes)); }
    await shot(s.page, 'coach-v3-schedule-post-Q7-003--01-signed-out-url'); await s.ctx.close();
  });
  console.log('LOG', JSON.stringify({ f: A.log.failed.slice(0, 14), c: A.log.console.slice(0, 6) }));
  await A.ctx.close();
}
