import { shot, text, toClasses, jump, buttons, step } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page; console.log('signin ms', A.signinMs);
  const T = async (re, pg = p) => JSON.stringify(((await text(pg)).match(re) || []).slice(0, 8));
  const dialogs = []; p.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
  await step(p, 'cancel-sweep', async () => {
    await jump(p, '2026-12-31'); await p.getByRole('button', { name: 'Cancel class Clay Q39 at 18:00' }).click(); await p.waitForTimeout(1500);
    console.log('CANCEL DIALOG', await T(/[^\n]*(famil|reason|Reason|affected|Nothing|sent)[^\n]*/g)); await shot(p, 'cancel-reason-X-003--01-cancel-dialog');
    const box = p.getByLabel('Reason for cancelling (families will see it)'); const btn = p.getByRole('button', { name: 'Confirm cancel class' });
    for (const [n, v] of [['blank', ''], ['spaces', '     '], ['aa', 'aa'], ['aaa', 'aaa'], ['a300', 'a'.repeat(300)], ['a301', 'a'.repeat(301)], ['unicode', 'आरव शर्मा'], ['probe', '<img src=x onerror=alert(1)>']]) {
      await box.fill(v); await p.waitForTimeout(300); const w = A.log.writes.length;
      if (['blank', 'spaces', 'aa'].includes(n)) { await btn.click(); await p.waitForTimeout(1500); }
      console.log('CREASON', n, 'len', (await box.inputValue()).length, 'disabled', await btn.getAttribute('aria-disabled'), 'writes', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(at least|or fewer|reason)[^\n]*/g));
      if (n === 'aa') await shot(p, 'cancel-reason-X-003--02-reason-2-chars-refused'); if (n === 'a301') await shot(p, 'cancel-reason-X-004--01-reason-301');
    }
    await box.fill('Test reason: coach unwell (fictional)');
    await p.route('**/rpc/cancel_class', r => r.fulfill({ status: 500, body: '{"message":"forced"}' }));
    await btn.click(); await p.waitForTimeout(3500);
    console.log('CANCEL 500', await T(/[^\n]*(could not|try again|Reference|Cancelled|cancelled)[^\n]*/g), 'reason kept', await box.inputValue().catch(() => 'GONE')); await shot(p, 'cancel-reason-X-014--01-forced-500');
    await p.unroute('**/rpc/cancel_class'); await A.ctx.setOffline(true);
    await btn.click().catch(() => {}); await p.waitForTimeout(3500);
    console.log('CANCEL OFFLINE', await T(/[^\n]*(offline|could not|connection|try again|Reference)[^\n]*/gi), 'reason kept', await box.inputValue().catch(() => 'GONE')); await shot(p, 'cancel-reason-X-014--02-offline');
    await A.ctx.setOffline(false); await p.waitForTimeout(1500);
    const w = A.log.writes.length; await btn.dblclick().catch(() => {}); await p.waitForTimeout(5000);
    console.log('CANCEL RETRY writes', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(cancelled|Cancelled|notice|families|told)[^\n]*/g)); await shot(p, 'cancel-reason-X-014--03-retry-once');
  });
  await step(p, 'notice-preview', async () => {
    const send = p.getByRole('button', { name: /Send notice/ }).first(); console.log('SEND BTN', await send.count() ? await send.innerText() : 'none');
    const w = A.log.writes.length; await send.click(); await p.waitForTimeout(2000);
    console.log('AFTER SEND CLICK', await T(/[^\n]*(notice|families|Send|told|sent|preview|Keep)[^\n]*/gi), 'writes', JSON.stringify(A.log.writes.slice(w))); await shot(p, 'cancel-reason-X-020--01-send-notice-click');
    console.log('BUTTONS', JSON.stringify((await buttons(p)).slice(0, 40)));
  });
  await step(p, 'cancel-lost-response', async () => {
    await jump(p, '2026-12-20'); await p.getByRole('button', { name: 'Cancel class Clay Q39 at 17:00' }).click(); await p.waitForTimeout(1200);
    await p.getByLabel('Reason for cancelling (families will see it)').fill("Zoë O'Neil-D’Souza");
    await p.route('**/rpc/cancel_class', async r => { await r.fetch(); await r.abort('failed'); });
    await p.getByRole('button', { name: 'Confirm cancel class' }).click(); await p.waitForTimeout(4000);
    console.log('C LOST', await T(/[^\n]*(could not|try again|Reference|cancelled|Cancelled)[^\n]*/g)); await shot(p, 'cancel-reason-X-015--01-lost-response');
    await p.unroute('**/rpc/cancel_class');
    const b = p.getByRole('button', { name: 'Confirm cancel class' }); const w = A.log.writes.length;
    if (await b.count()) { await b.click(); await p.waitForTimeout(4000); }
    console.log('C LOST RETRY', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(could not|already|cancelled|Cancelled|Restore)[^\n]*/g)); await shot(p, 'cancel-reason-X-015--02-retry');
    await jump(p, '2026-12-20'); console.log('C LOST TRUTH', await T(/[^\n]*(17:00|Cancelled|Scheduled|Zoë)[^\n]*/g)); await shot(p, 'cancel-reason-X-015--03-stored-truth');
  });
  await step(p, 'restore', async () => {
    const w = A.log.writes.length; await p.getByRole('button', { name: 'Restore class Clay Q39 at 17:00' }).click(); await p.waitForTimeout(2500);
    const c = p.getByRole('button', { name: /^Restore|Confirm/ }).last(); if (await c.count()) { console.log('RESTORE confirm?', await c.innerText().catch(() => '')); }
    await p.waitForTimeout(2500); console.log('RESTORE writes', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(restored|Restored|on again|notice|Zoë|Scheduled|17:00)[^\n]*/g)); await shot(p, 'cancel-reason-SC-005--01-restored-reason-gone');
  });
  await step(p, 'national-holiday', async () => {
    for (const d of ['2026-12-25', '2026-12-24', '2027-01-26', '2027-03-14']) { await jump(p, d); console.log('NAT', d, await T(/[^\n]*(national holiday|Christmas|Republic)[^\n]*/g)); await shot(p, 'holiday-calendar-X-002--' + d); }
    await toClasses(p); await p.getByRole('button', { name: 'Jump to a date' }).click();
    for (const v of ['1999-12-31', '2101-01-01', '2027-02-29', '29-11-2026', '2026-13-01', '']) {
      const el = p.getByLabel('Class date (YYYY-MM-DD)'); let ok = 'filled'; await el.fill(v).catch(e => { ok = 'FILL REFUSED by date input: ' + String(e).split('\n')[0].slice(0, 80); });
      await p.getByRole('button', { name: 'Show date' }).click(); await p.waitForTimeout(1500);
      console.log('JUMPVAL', JSON.stringify(v), ok, 'value', await el.inputValue(), await T(/[^\n]*(Enter|valid|between|YYYY|Check)[^\n]*/g));
    }
    await shot(p, 'holiday-calendar-X-003--01-invalid-dates');
  });
  await step(p, 'holiday-offline', async () => {
    await jump(p, '2026-12-27'); await p.getByRole('button', { name: 'Holidays' }).click(); await p.waitForTimeout(1000);
    await p.getByRole('button', { name: 'Mark this day as a holiday' }).click(); await p.waitForTimeout(800);
    console.log('HOL DIALOG', await T(/[^\n]*(holiday|cancel|Keep)[^\n]*/gi)); await shot(p, 'schedule-changes-X-016--01-holiday-confirm');
    let w = A.log.writes.length; await p.getByRole('button', { name: 'Keep classes' }).click(); await p.waitForTimeout(1500);
    console.log('HOL DECLINE writes', JSON.stringify(A.log.writes.slice(w)));
    await A.ctx.setOffline(true); await p.getByRole('button', { name: 'Mark this day as a holiday' }).click(); await p.getByRole('button', { name: 'Cancel classes' }).click(); await p.waitForTimeout(4000);
    console.log('HOL OFFLINE', await T(/[^\n]*(offline|could not|connection|try again|Reference|Holiday set)[^\n]*/gi)); await shot(p, 'schedule-changes-X-010--01-holiday-offline');
    await A.ctx.setOffline(false); await p.waitForTimeout(1500);
    w = A.log.writes.length; await p.getByRole('button', { name: 'Mark this day as a holiday' }).click(); await p.getByRole('button', { name: 'Cancel classes' }).click(); await p.waitForTimeout(5000);
    console.log('HOL RETRY writes', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(Holiday set|cancelled|Cancelled|notified|told|could not)[^\n]*/g)); await shot(p, 'schedule-changes-X-010--02-holiday-retry');
    await jump(p, '2026-12-27'); console.log('HOL TRUTH', await T(/[^\n]*(00:00|Cancelled|Scheduled|Holiday)[^\n]*/g)); await shot(p, 'schedule-changes-X-010--03-holiday-stored');
  });
  await step(p, 'reminder', async () => {
    await jump(p, '2026-12-13'); const rb = p.getByRole('button', { name: 'Remind families about Clay Q39 at 17:00' });
    console.log('REMIND btn', await rb.count());
    await A.ctx.setOffline(true); await rb.click(); await p.waitForTimeout(3500);
    console.log('REM OFFLINE', await T(/[^\n]*(offline|could not|connection|try again|Reference|notified|Retry)[^\n]*/gi)); await shot(p, 'class-reminders-X-010--01-offline');
    await A.ctx.setOffline(false); await p.waitForTimeout(1500);
    const w = A.log.writes.length; const r2 = p.getByRole('button', { name: /Retry|Remind families about Clay Q39 at 17:00/ }).first(); await r2.dblclick(); await p.waitForTimeout(5000);
    console.log('REM DBL writes', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(notified|could not|already|Retry|sent)[^\n]*/gi)); await shot(p, 'class-reminders-X-008--01-double-tap');
    await p.route('**/rest/v1/announcements*', r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
    await jump(p, '2026-12-13'); console.log('REM LOADFAIL', await T(/[^\n]*(could not|Retry|Remind|notified)[^\n]*/g)); await shot(p, 'class-reminders-X-013--01-announcements-load-503');
    await p.unroute('**/rest/v1/announcements*');
    await jump(p, '2026-12-31'); console.log('REM CANCELLED class btn', await p.getByRole('button', { name: 'Remind families about Clay Q39 at 18:00' }).count()); await shot(p, 'class-reminders-X-029--01-cancelled-no-button');
  });
  await step(p, 'instructor-fail', async () => {
    await jump(p, '2026-12-13'); await p.getByRole('button', { name: 'Edit class Clay Q39 at 17:00' }).click(); await p.waitForTimeout(1200);
    const ins = p.getByLabel("Instructor for this class (optional, leave blank to use the batch's)", { exact: true }); await ins.fill('आरव शर्मा');
    await p.route('**/rpc/set_class_instructor', r => r.fulfill({ status: 500, body: '{"message":"forced"}' }));
    await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4000);
    console.log('INS 500', await T(/[^\n]*(instructor|Instructor|could not|saved|Reference)[^\n]*/g), 'field', await ins.inputValue().catch(() => 'GONE')); await shot(p, 'class-instructor-X-014--01-forced-500');
    await p.unroute('**/rpc/set_class_instructor'); await A.ctx.setOffline(true);
    const sv = p.getByRole('button', { name: 'Save class' }); if (await sv.count()) { await sv.click(); await p.waitForTimeout(3500); }
    else { await p.getByRole('button', { name: 'Edit class Clay Q39 at 17:00' }).click().catch(() => {}); }
    console.log('INS OFFLINE', await T(/[^\n]*(offline|could not|connection|Reference|saved)[^\n]*/gi)); await shot(p, 'class-instructor-X-014--02-offline');
    await A.ctx.setOffline(false); await p.waitForTimeout(1500);
    await jump(p, '2026-12-13'); await p.getByRole('button', { name: 'Edit class Clay Q39 at 17:00' }).click(); await p.waitForTimeout(1200);
    await ins.fill('आरव शर्मा'); const w = A.log.writes.length; await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4500);
    console.log('INS RETRY', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(saved|instructor|could not)[^\n]*/gi));
    await jump(p, '2026-12-13'); console.log('INS TRUTH', await T(/[^\n]*(आरव|Instructor|instructor|17:00)[^\n]*/g)); await shot(p, 'class-instructor-X-014--03-retry-stored');
  });
  console.log('DIALOGS', JSON.stringify(dialogs)); console.log('LOG', JSON.stringify({ f: A.log.failed.slice(0, 14), c: A.log.console.slice(0, 6) }));
  await A.ctx.close();
}
