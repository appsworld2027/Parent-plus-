import { shot, text, toClasses, jump, buttons, step, BASE } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs?v=2';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page;
  const T = async (re, pg = p) => JSON.stringify(((await text(pg)).match(re) || []).slice(0, 10));
  await step(p, 'reschedule', async () => {
    await jump(p, '2026-12-19'); await p.getByRole('button', { name: 'Edit class Clay Q39 at 17:00' }).click(); await p.waitForTimeout(1200);
    await p.getByLabel('Start time (HH:MM, 24 hour)', { exact: true }).fill('18:00'); await p.getByLabel('End time (HH:MM, 24 hour)', { exact: true }).fill('19:00');
    const w = A.log.writes.length; await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4500);
    console.log('RESCHED', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(saved|moved|families|notice|18:00)[^\n]*/g)); await shot(p, 'venue-reschedule-history-SC-010--01-class-moved');
  });
  await step(p, 'venue', async () => {
    await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1500);
    await p.getByRole('button', { name: 'Batches', exact: true }).click(); await p.waitForTimeout(1500);
    await p.getByRole('button', { name: 'Open batch Clay Q39' }).click(); await p.waitForTimeout(3000);
    const v = p.getByLabel('Venue', { exact: true }); await v.scrollIntoViewIfNeeded();
    console.log('BATCH PAGE', await T(/[^\n]*(Venue|Rent|Rescheduled|→|Ends within|Make-up|missed)[^\n]*/g)); await shot(p, 'venue-reschedule-history-SC-009--01-batch-page');
    await v.fill('Community hall (fictional)'); await p.getByLabel('Rent or booking note').fill('Rs 500 per class, society approval pending (fictional)');
    let w = A.log.writes.length; await p.getByRole('button', { name: 'Save venue note' }).click(); await p.waitForTimeout(3000);
    console.log('VENUE SAVE', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(Venue note|could not)[^\n]*/g));
    for (const [d, tag] of [['2027-01-20', '45'], ['2027-01-21', '46']]) {
      const f = p.getByLabel('Rental end date'); await f.fill(d); w = A.log.writes.length; await p.getByRole('button', { name: 'Save rental end' }).click(); await p.waitForTimeout(3000);
      await p.reload(); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 45000 }); await p.waitForTimeout(1500);
      await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Batches', exact: true }).click(); await p.waitForTimeout(1200);
      await p.getByRole('button', { name: 'Open batch Clay Q39' }).click(); await p.waitForTimeout(3000); await p.getByLabel('Venue', { exact: true }).scrollIntoViewIfNeeded();
      console.log('RENTAL END', d, JSON.stringify(A.log.writes.slice(w)), 'pill', await p.getByText('Ends within 45 days').count(), await T(/[^\n]*(Venue|Rent|Rental|Ends within|Rescheduled|→)[^\n]*/g)); await shot(p, 'venue-reschedule-history-CP6.2-B--' + tag + '-days');
    }
  });
  await step(p, 'excused-offline', async () => {
    await jump(p, '2026-12-06'); await p.getByRole('button', { name: 'Attendance for Clay Q39 at 14:00' }).click(); await p.getByRole('button', { name: 'Save attendance to class' }).waitFor(); await p.waitForTimeout(2500);
    for (const n of ['Aarav', 'Kiara', 'Ria']) await p.getByRole('radio', { name: n + ' Test: excused' }).click();
    await A.ctx.setOffline(true); const w = A.log.writes.length; await p.getByRole('button', { name: 'Save attendance to class' }).click(); await p.waitForTimeout(3000);
    console.log('EXC OFFLINE', JSON.stringify(A.log.writes.slice(w)), await T(/[^\n]*(offline|Not saved|draft|saved)[^\n]*/gi)); await shot(p, 'excused-attendance-X-010--01-offline-save');
    await A.ctx.setOffline(false); await p.waitForTimeout(3000);
    const w2 = A.log.writes.length; await p.getByRole('button', { name: 'Save attendance to class' }).dblclick(); await p.waitForTimeout(5000);
    console.log('EXC RETRY', JSON.stringify(A.log.writes.slice(w2)), await T(/[^\n]*(saved|Excused|draft|online)[^\n]*/gi)); await shot(p, 'excused-attendance-X-010--02-retry-once');
  });
  await step(p, 'holiday-offline2', async () => {
    await jump(p, '2026-12-29'); await p.getByRole('button', { name: 'Holidays' }).click(); await p.waitForTimeout(1000);
    await A.ctx.setOffline(true); await p.getByRole('button', { name: 'Mark this day as a holiday' }).click(); await p.getByRole('button', { name: 'Cancel classes' }).click(); await p.waitForTimeout(5000);
    console.log('HOL2 OFFLINE', await T(/[^\n]*(offline|could not|not|Reference|Holiday set|Retry)[^\n]*/gi)); await p.evaluate(() => window.scrollTo(0, 0)); await shot(p, 'schedule-changes-X-010--04-holiday-offline-top');
    await A.ctx.setOffline(false); await p.waitForTimeout(3000); await jump(p, '2026-12-29');
    console.log('HOL2 TRUTH', await T(/[^\n]*(16:30|Cancelled|Scheduled|Holiday)[^\n]*/g)); await shot(p, 'schedule-changes-X-010--05-holiday-offline-stored-truth');
  });
  await step(p, 'post-tab', async () => {
    await p.getByRole('tab', { name: 'Post' }).click(); await p.waitForTimeout(3000);
    console.log('POST TAB', (await text(p)).slice(0, 1500).replace(/\n/g, ' | ')); console.log('POST BTNS', JSON.stringify((await buttons(p)).slice(0, 40))); await shot(p, 'coach-v3-post-contract-Q7-014--01-post-tab');
  });
  console.log('LOG', JSON.stringify({ f: A.log.failed.slice(0, 10), c: A.log.console.slice(0, 6) }));
  await A.ctx.close();
}
