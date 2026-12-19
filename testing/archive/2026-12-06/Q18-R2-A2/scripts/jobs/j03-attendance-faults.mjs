// Attendance load failures, excused double-tap, correction reason sweep, offline/forced error/lost response, two devices, history.
import { shot, text, toClasses, jump, buttons, step } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page; console.log('signin ms', A.signinMs);
  const T = async (re) => JSON.stringify(((await text(p)).match(re) || []).slice(0, 8));
  const cls = 'Attendance for Clay Q39 at 10:00';
  async function openCls(pg = p, c = cls) { await jump(pg, '2026-12-06'); await pg.getByRole('button', { name: c }).click(); await pg.getByText(/marked/).first().waitFor({ timeout: 30000 }); await pg.waitForTimeout(1500); }
  await step(p, 'load-fail-schedule', async () => {
    await p.route('**/rest/v1/class_sessions*', r => r.fulfill({ status: 503, body: '{"message":"forced"}' }));
    await p.getByRole('tab', { name: 'Schedule' }).click(); await p.waitForTimeout(6000);
    console.log('SCHEDULE LOAD FAIL', await T(/[^\n]*(could not|Retry|try again|Reference|No classes|nothing|empty|reconnect)[^\n]*/gi)); await shot(p, 'schedule-changes-X-013--01-classes-load-503');
    await p.unroute('**/rest/v1/class_sessions*');
    const r = p.getByRole('button', { name: /Retry|Try again/ }).first(); if (await r.count()) { await r.click(); await p.waitForTimeout(4000); }
    console.log('AFTER RETRY', await T(/[^\n]*(Clay Q39|could not|Retry)[^\n]*/gi)); await shot(p, 'schedule-changes-X-013--02-after-retry');
  });
  await step(p, 'load-fail-attendance', async () => {
    await p.route('**/rest/v1/attendance?*', r => r.fulfill({ status: 503, body: '{"message":"forced"}' }));
    await jump(p, '2026-12-06'); await p.getByRole('button', { name: cls }).click(); await p.waitForTimeout(6000);
    console.log('ATT LOAD FAIL', await T(/[^\n]*(could not|Retry|try again|Reference|marked|No children|nothing)[^\n]*/gi)); await shot(p, 'excused-attendance-X-013--01-attendance-load-503');
    console.log('RADIOS while failed', await p.getByRole('radio').count());
    await p.unroute('**/rest/v1/attendance?*');
  });
  await step(p, 'excused-dbl', async () => {
    await openCls();
    await p.getByRole('radio', { name: 'Aarav Test: present' }).click(); await p.getByRole('radio', { name: 'Kiara Test: excused' }).click(); await p.getByRole('radio', { name: 'Ria Test: absent' }).click();
    const w = A.log.writes.length; await p.getByRole('button', { name: 'Save attendance to class' }).dblclick(); await p.waitForTimeout(5000);
    console.log('EXCUSED DBL writes', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(saved|Excused|Please wait)[^\n]*/gi)); await shot(p, 'excused-attendance-X-008--01-double-tap-saved-once');
  });
  await step(p, 'corr-sweep', async () => {
    await openCls(); await p.getByRole('radio', { name: 'Ria Test: present' }).click(); await p.waitForTimeout(800);
    const box = p.getByLabel('Reason for the correction'); const btn = p.getByRole('button', { name: /Save correction with reason/ });
    for (const [n, v] of [['blank', ''], ['spaces', '     '], ['aa', 'aa'], ['aaa', 'aaa'], ['a300', 'a'.repeat(300)], ['a301', 'a'.repeat(301)]]) {
      await box.fill(v); await p.waitForTimeout(400);
      console.log('REASON', n, 'len', (await box.inputValue()).length, 'btnDisabled', await btn.getAttribute('aria-disabled'), await T(/[^\n]*(at least|or fewer)[^\n]*/g));
      if (n === 'aa') await shot(p, 'attendance-correction-X-003--01-reason-2-chars');
      if (n === 'spaces') await shot(p, 'attendance-correction-X-003--02-reason-spaces');
    }
  });
  await step(p, 'corr-forced-error', async () => {
    const box = p.getByLabel('Reason for the correction'); await box.fill('Test reason: coach unwell (fictional)');
    await p.route('**/rpc/correct_class_attendance', r => r.fulfill({ status: 500, body: '{"message":"forced"}' }));
    const w = A.log.writes.length; await p.getByRole('button', { name: /Save correction with reason/ }).click(); await p.waitForTimeout(4000);
    console.log('CORR 500', await T(/[^\n]*(could not|try again|Reference|corrected|saved|not)[^\n]*/gi), 'reason kept', await box.inputValue().catch(() => 'GONE'), 'Ria present still', await p.getByRole('radio', { name: 'Ria Test: present' }).getAttribute('aria-checked'));
    await shot(p, 'attendance-correction-X-014--01-forced-500'); await p.unroute('**/rpc/correct_class_attendance');
    await A.ctx.setOffline(true); await p.getByRole('button', { name: /Save correction with reason/ }).click(); await p.waitForTimeout(4000);
    console.log('CORR OFFLINE', await T(/[^\n]*(offline|could not|try again|Reference|connection)[^\n]*/gi), 'reason kept', await box.inputValue().catch(() => 'GONE')); await shot(p, 'attendance-correction-X-014--02-offline');
    await A.ctx.setOffline(false); await p.waitForTimeout(1500);
    const w2 = A.log.writes.length; await p.getByRole('button', { name: /Save correction with reason/ }).dblclick(); await p.waitForTimeout(5000);
    console.log('CORR RETRY writes', JSON.stringify(A.log.writes.slice(w2)), await T(/[^\n]*(corrected|saved|Correction|could not)[^\n]*/gi)); await shot(p, 'attendance-correction-X-014--03-retry-once');
    await p.getByRole('button', { name: 'View attendance history' }).click(); await p.waitForTimeout(3000);
    console.log('HISTORY', await T(/[^\n]*(Ria Test|Aarav Test|Kiara Test|First mark|Changed|reason|coach unwell)[^\n]*/gi)); await shot(p, 'attendance-correction-X-014--04-history-one-entry');
  });
  await step(p, 'history-load-fail', async () => {
    await openCls(); await p.route('**/rest/v1/attendance_history*', r => r.fulfill({ status: 503, body: '{}' }));
    await p.getByRole('button', { name: 'View attendance history' }).click(); await p.waitForTimeout(3500);
    console.log('HISTORY 503', await T(/[^\n]*(could not|No changes|history|Reference)[^\n]*/gi)); await shot(p, 'attendance-correction-X-017--01-history-load-503');
    await p.unroute('**/rest/v1/attendance_history*');
  });
  await step(p, 'corr-lost-response', async () => {
    await openCls(); await p.getByRole('radio', { name: 'Kiara Test: present' }).click(); await p.getByLabel('Reason for the correction').fill('आरव शर्मा');
    await p.route('**/rpc/correct_class_attendance', async r => { await r.fetch(); await r.abort('failed'); });
    await p.getByRole('button', { name: /Save correction with reason/ }).click(); await p.waitForTimeout(4500);
    console.log('LOST RESP', await T(/[^\n]*(could not|try again|Reference|changed|saved|not)[^\n]*/gi)); await shot(p, 'attendance-correction-X-015--01-lost-response');
    await p.unroute('**/rpc/correct_class_attendance');
    const w = A.log.writes.length; const b = p.getByRole('button', { name: /Save correction with reason|Reopen saved attendance/ }).first(); if (await b.count() && await b.isEnabled()) await b.click(); await p.waitForTimeout(4500);
    console.log('LOST RETRY', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(could not|changed|saved|Correct|Reopen|not)[^\n]*/gi)); await shot(p, 'attendance-correction-X-015--02-retry');
    await openCls(); await p.getByRole('button', { name: 'View attendance history' }).click(); await p.waitForTimeout(3000);
    console.log('HISTORY after lost', await T(/[^\n]*(Kiara Test|आरव)[^\n]*/g)); await shot(p, 'attendance-correction-X-015--03-history');
  });
  await step(p, 'two-devices', async () => {
    const B = await signIn(); const q = B.page;
    await openCls(); await openCls(q);
    await p.getByRole('radio', { name: 'Aarav Test: late' }).click(); await p.getByLabel('Reason for the correction').fill("Zoë O'Neil-D’Souza");
    await q.getByRole('radio', { name: 'Aarav Test: absent' }).click(); await q.getByLabel('Reason for the correction').fill('<script>alert(1)</script>');
    await Promise.all([p.getByRole('button', { name: /Save correction with reason/ }).click(), q.getByRole('button', { name: /Save correction with reason/ }).click()]);
    await p.waitForTimeout(6000);
    console.log('DEV A', await T(/[^\n]*(corrected|saved|changed|could not|Reopen)[^\n]*/gi)); await shot(p, 'attendance-correction-X-029--01-device-a');
    console.log('DEV B', JSON.stringify(((await text(q)).match(/[^\n]*(corrected|saved|changed|could not|Reopen)[^\n]*/gi) || []).slice(0, 6))); await shot(q, 'attendance-correction-X-029--02-device-b');
    await openCls(); await p.getByRole('button', { name: 'View attendance history' }).click(); await p.waitForTimeout(3000);
    console.log('HISTORY after 2dev', await T(/[^\n]*(Aarav Test|Zoë|script)[^\n]*/g)); console.log('CHECKED', JSON.stringify(await p.getByRole('radio', { checked: true }).evaluateAll(es => es.map(e => e.getAttribute('aria-label'))))); await shot(p, 'attendance-correction-X-029--03-server-truth');
    await B.ctx.close();
  });
  console.log('LOG', JSON.stringify({ f: A.log.failed.slice(0, 14), c: A.log.console.slice(0, 6) }));
  await A.ctx.close();
}
