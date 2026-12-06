import { shot, text, jump, step } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs?v=2';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page;
  const T = async (re) => JSON.stringify(((await text(p)).match(re) || []).slice(0, 10));
  await step(p, 'hist503', async () => {
    await jump(p, '2026-12-06'); await p.getByRole('button', { name: 'Attendance for Clay Q39 at 14:00' }).click(); await p.getByRole('button', { name: 'Save attendance to class' }).waitFor(); await p.waitForTimeout(2500);
    await p.route('**/rest/v1/attendance_history*', r => r.fulfill({ status: 503, body: '{}' }));
    await p.getByRole('button', { name: 'View attendance history' }).click();
    for (const t of [5, 25]) { await p.waitForTimeout(t === 5 ? 5000 : 20000); console.log('HIST503 t' + t, await T(/[^\n]*(could not|No changes recorded|Loading history|Reference)[^\n]*/g)); await shot(p, 'attendance-correction-X-017--0' + (t === 5 ? 3 : 4) + '-history-503-t' + t + 's'); }
    await p.unroute('**/rest/v1/attendance_history*');
  });
  await step(p, 'hol503', async () => {
    await p.route(/rest\/v1\/academy_holidays/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
    await jump(p, '2026-12-24'); await p.getByRole('button', { name: 'Holidays' }).click();
    for (const t of [10, 30]) { await p.waitForTimeout(t === 10 ? 10000 : 20000); console.log('HOL503 t' + t, await T(/[^\n]*(could not|No holidays|Try again|Loading)[^\n]*/g)); await p.getByText('Your holidays').scrollIntoViewIfNeeded().catch(() => {}); await shot(p, 'holiday-calendar-X-009--0' + (t === 10 ? 2 : 3) + '-holidays-503-t' + t + 's'); }
    await p.unroute(/rest\/v1\/academy_holidays/);
  });
  await A.ctx.close();
}
