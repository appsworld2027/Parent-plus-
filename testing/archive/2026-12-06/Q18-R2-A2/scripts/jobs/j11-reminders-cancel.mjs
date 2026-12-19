import { shot, text, toClasses, jump, step } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs?v=2';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page;
  const T = async (re, pg = p) => JSON.stringify(((await text(pg)).match(re) || []).slice(0, 10));
  await step(p, 'reminder', async () => {
    await jump(p, '2026-12-13'); const rb = p.getByRole('button', { name: 'Remind families about Clay Q39 at 17:00' });
    console.log('REMIND btn', await rb.count()); await shot(p, 'class-reminders-X-016--01-class-card-before');
    await A.ctx.setOffline(true); let w = A.log.writes.length; await rb.click(); await p.waitForTimeout(4000);
    console.log('REM OFFLINE', await T(/[^\n]*(offline|could not|not|Reference|notified|Retry|told)[^\n]*/gi)); await shot(p, 'class-reminders-X-010--01-offline');
    await A.ctx.setOffline(false); await p.waitForTimeout(2500);
    w = A.log.writes.length; const r2 = p.getByRole('button', { name: /^Retry|Remind families about Clay Q39 at 17:00/ }).first(); await r2.dblclick(); await p.waitForTimeout(6000);
    console.log('REM DBL writes', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(notified|could not|already|Retry|sent|told)[^\n]*/gi)); await shot(p, 'class-reminders-X-008--01-double-tap');
    await p.route('**/rest/v1/class_sessions*', r => r.fulfill({ status: 503, body: '{}' }));
    await p.getByRole('tab', { name: 'Today' }).click(); await p.waitForTimeout(1500); await p.getByRole('tab', { name: 'Schedule' }).click(); await p.waitForTimeout(12000);
    console.log('REM LOADFAIL', await T(/[^\n]*(could not|Retry|Remind|Reference)[^\n]*/g)); await shot(p, 'class-reminders-X-013--01-classes-load-503');
    await p.unroute('**/rest/v1/class_sessions*');
  });
  await step(p, 'cancel-lost', async () => {
    await p.reload(); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(1500);
    await jump(p, '2026-12-20'); await p.getByRole('button', { name: 'Cancel class Clay Q39 at 17:00' }).click(); await p.waitForTimeout(1200);
    await p.getByLabel('Reason for cancelling (families will see it)').fill("Zoë O'Neil-D’Souza");
    await p.route('**/rpc/cancel_class', async r => { await r.fetch(); await r.abort('failed'); });
    const t = Date.now(); await p.getByRole('button', { name: 'Confirm cancel class' }).click();
    await p.getByText(/not cancelled|Class cancelled/).first().waitFor({ timeout: 60000 }).catch(() => {});
    console.log('C LOST ms', Date.now() - t, await T(/[^\n]*(not cancelled|Class cancelled|Reference|Cancelling)[^\n]*/g)); await shot(p, 'cancel-reason-X-015--03-lost-response');
    await p.unroute('**/rpc/cancel_class');
    const b = p.getByRole('button', { name: 'Confirm cancel class' }); const w = A.log.writes.length;
    if (await b.count() && await b.isEnabled()) { await b.click(); await p.getByText(/not cancelled|Class cancelled|already/).first().waitFor({ timeout: 60000 }).catch(() => {}); }
    console.log('C LOST RETRY', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(not cancelled|Class cancelled|already|Reference|Cancelling)[^\n]*/g)); await shot(p, 'cancel-reason-X-015--04-retry');
    await p.reload(); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(1500);
    await jump(p, '2026-12-20'); console.log('C TRUTH', await T(/[^\n]*(17:00|Cancelled|Scheduled|Zoë)[^\n]*/g)); await shot(p, 'cancel-reason-X-015--05-stored-truth');
  });
  await step(p, 'nat-invalid', async () => {
    for (const d of ['2026-12-24', '2027-01-26']) { await jump(p, d); console.log('NAT', d, await T(/[^\n]*(national holiday)[^\n]*/g)); await shot(p, 'holiday-calendar-X-002--' + d); }
    for (const v of ['1999-12-31', '2101-01-01', '2027-02-29', '29-11-2026', '2026-13-01', '']) {
      await jump(p, '2026-12-24'); const el = p.getByLabel('Class date (YYYY-MM-DD)'); let ok = 'filled';
      if (!await el.count()) await p.getByRole('button', { name: 'Jump to a date' }).click();
      await el.fill(v, { timeout: 4000 }).catch(e => { ok = 'REFUSED by the date input'; });
      await p.getByRole('button', { name: 'Show date' }).click(); await p.waitForTimeout(1500);
      console.log('JUMPVAL', JSON.stringify(v), ok, 'value', JSON.stringify(await el.inputValue().catch(() => '?')), await T(/[^\n]*(Enter|valid|between|YYYY|Check)[^\n]*/g));
      if (v === '1999-12-31') await shot(p, 'holiday-calendar-X-003--01-date-1999');
      if (v === '') await shot(p, 'holiday-calendar-X-003--02-date-blank');
    }
  });
  console.log('LOG', JSON.stringify({ f: A.log.failed.slice(0, 10), c: A.log.console.slice(0, 6) })); await A.ctx.close();
}
