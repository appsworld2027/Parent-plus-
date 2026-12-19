import { shot, text, toClasses, jump, buttons, step, BASE } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs?v=2';
export default async function ({ signIn, newPage, pw, email }) {
  const A = await signIn(); const p = A.page;
  const T = async (re, pg = p) => JSON.stringify(((await text(pg)).match(re) || []).slice(0, 10));
  await step(p, 'advanced-2359', async () => {
    await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor();
    await p.getByLabel('Start date (YYYY-MM-DD)', { exact: true }).fill('2026-12-30'); await p.getByLabel('Start time (HH:MM, 24 hour)', { exact: true }).fill('23:59');
    await p.getByRole('button', { name: 'More class settings' }).click(); await p.waitForTimeout(800);
    await p.getByLabel('End date (YYYY-MM-DD)', { exact: true }).fill('2026-12-31'); await p.getByLabel('End time (HH:MM, 24 hour)', { exact: true }).fill('00:30');
    console.log('ADV radios', JSON.stringify(await p.getByRole('radio').evaluateAll(es => es.map(e => e.getAttribute('aria-label')))), await T(/[^\n]*(To cancel a class|Class status)[^\n]*/g));
    await p.getByText('Class status').scrollIntoViewIfNeeded(); await shot(p, 'cancel-reason-SC-006--01-edit-form-no-cancel-radio');
    const w = A.log.writes.length; await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4500);
    console.log('2359', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(saved|must|Enter)[^\n]*/g)); await shot(p, 'core-classes-attendance-X-008--04-start-2359-next-day-end');
  });
  await step(p, 'history-503-long', async () => {
    await jump(p, '2026-12-06'); await p.getByRole('button', { name: 'Attendance for Clay Q39 at 10:00' }).click(); await p.getByRole('button', { name: 'Save attendance to class' }).waitFor(); await p.waitForTimeout(2500);
    await p.route('**/rest/v1/attendance_history*', r => r.fulfill({ status: 503, body: '{}' }));
    await p.getByRole('button', { name: 'View attendance history' }).click(); await p.waitForTimeout(20000);
    console.log('HIST503 t20', await T(/[^\n]*(could not|No changes|Loading history|Reference)[^\n]*/g)); await shot(p, 'attendance-correction-X-017--02-history-503-t20s');
    await p.unroute('**/rest/v1/attendance_history*');
  });
  await step(p, 'holidays-503', async () => {
    await p.route(/rest\/v1\/[a-z_]*holiday/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
    await jump(p, '2026-12-24'); await p.getByRole('button', { name: 'Holidays' }).click(); await p.waitForTimeout(6000);
    console.log('HOL503', await T(/[^\n]*(could not|No holidays|Try again|national holiday)[^\n]*/g)); await p.getByText('Your holidays').scrollIntoViewIfNeeded().catch(() => {}); await shot(p, 'holiday-calendar-X-009--01-holidays-503');
    await p.unroute(/rest\/v1\/[a-z_]*holiday/);
  });
  await step(p, 'jump-boundaries', async () => {
    for (const d of ['2000-01-01', '2028-02-29', '2100-12-31']) { await p.goto(BASE); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(1500); await jump(p, d); await p.waitForTimeout(2000); console.log('JUMP', d, await T(/[^\n]*(16:30|could not|Reference|No classes)[^\n]*/g)); await shot(p, 'core-classes-attendance-X-005--list-' + d); }
  });
  for (const [time, tag] of [['2026-12-24T18:29:00Z', 'dec24-2359ist'], ['2026-12-24T18:31:00Z', 'dec25-0001ist']]) {
    const s = await newPage({ tz: 'America/Los_Angeles' }); const q = s.page;
    await step(q, 'clock-' + tag, async () => {
      await q.clock.install({ time: new Date(time) }); await q.goto(BASE); await q.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 40000 });
      await q.getByRole('textbox', { name: 'Email address' }).fill(email); await q.getByLabel('Password', { exact: true }).fill(pw); await q.getByRole('button', { name: 'Sign in', exact: true }).click();
      await q.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await q.waitForTimeout(2000); await toClasses(q);
      console.log('HOLCLOCK', tag, await T(/[^\n]*(national holiday|Christmas|No classes scheduled for)[^\n]*/g, q)); await shot(q, 'holiday-calendar-X-011--' + tag);
    });
    await s.ctx.close();
  }
  console.log('LOG', JSON.stringify({ f: A.log.failed.slice(0, 10), c: A.log.console.slice(0, 6) }));
  await A.ctx.close();
}
