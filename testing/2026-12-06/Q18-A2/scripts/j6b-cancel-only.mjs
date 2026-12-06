// Q26 J6: S-34 cancel with reason, notice not yet sent, send twice, restore; reminders; S-33 cannot teach today.
import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
const T = async (re) => ((await text(p)).match(re) || []).slice(0, 8);
async function jump(d) { await toClasses(p); await p.getByRole('button', { name: 'Jump to a date' }).click(); await p.getByLabel('Class date (YYYY-MM-DD)').fill(d); await p.getByRole('button', { name: 'Show date' }).click(); await p.waitForTimeout(2500); }
async function step(name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(p, 'Q26-' + name + '--fail'); console.log((await text(p)).slice(0, 900).replace(/\n/g, ' | ')); } }
await step('cancel', async () => {
  await jump('2026-12-31'); await p.getByRole('button', { name: 'Cancel class Clay Saturday Q26 at 20:00' }).click(); await p.waitForTimeout(1500);
  console.log('CANCEL UI', (await text(p)).match(/[^\n]*(reason|rain|unwell|Venue|Other|affected|notify|Nothing is sent|Cancel)[^\n]*/gi));
  await shot(p, 'schedule-changes-V4-S-34--01-cancel-dialog');
  const rain = p.getByText('Heavy rain', { exact: true }); if (await rain.count()) await rain.first().click(); else { const l = p.getByLabel(/reason/i).first(); await l.fill('Heavy rain'); }
  await p.waitForTimeout(500); await shot(p, 'schedule-changes-V4-S-34--02-reason-chosen');
  const w = A.log.writes.length; const btn = p.getByRole('button', { name: /^Cancel (this )?class$|Confirm cancel|Cancel class and/i }).last();
  await btn.dblclick(); await p.waitForTimeout(4500);
  console.log('CANCEL writes', A.log.writes.slice(w)); console.log('AFTER CANCEL', await T(/[^\n]*(Cancelled|Heavy rain|not been told|notice|Restore|families)[^\n]*/gi));
  await shot(p, 'schedule-changes-V4-S-34--03-cancelled-not-told');
});
await step('notice', async () => {
  const send = p.getByRole('button', { name: /Send notice|Tell families|Notify/i }).first();
  const w = A.log.writes.length; await send.dblclick(); await p.waitForTimeout(4500);
  console.log('NOTICE writes', A.log.writes.slice(w)); console.log('AFTER NOTICE', await T(/[^\n]*(told|notice|sent|families)[^\n]*/gi));
  await shot(p, 'schedule-changes-V4-S-34--04-notice-sent-once');
});
await step('restore', async () => {
  const w = A.log.writes.length; await p.getByRole('button', { name: /Restore/i }).first().click(); await p.waitForTimeout(1500);
  const c = p.getByRole('button', { name: /Restore|Confirm/i }).last(); if (await c.count()) await c.click().catch(() => {}); await p.waitForTimeout(4000);
  console.log('RESTORE writes', A.log.writes.slice(w)); await jump('2026-12-31');
  console.log('AFTER RESTORE list', await T(/[^\n]*(20:00|Scheduled|Cancelled)[^\n]*/gi)); await shot(p, 'schedule-changes-V4-S-34--05-restored-one-row');
});
if(0) await step('reminder', async () => {
  await jump('2026-12-31'); await p.getByRole('button', { name: 'Remind families about Clay Saturday Q26 at 20:00' }).click(); await p.waitForTimeout(2000);
  console.log('REMINDER UI', await T(/[^\n]*(remind|send|famil|connected|no parent)[^\n]*/gi)); await shot(p, 'class-reminders-X-002--01-reminder');
  const s = p.getByRole('button', { name: /Send reminder|Send/i }).first(); if (await s.count()) { const w = A.log.writes.length; await s.dblclick(); await p.waitForTimeout(4000); console.log('REMINDER writes', A.log.writes.slice(w), await T(/[^\n]*(remind|sent|famil|no )[^\n]*/gi)); await shot(p, 'class-reminders-X-002--02-after-send'); }
});
if(0) await step('s33', async () => {
  // add 20:00 class today so something is left today
  await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor();
  await p.getByLabel('Start date (YYYY-MM-DD)', { exact: true }).fill('2026-12-06'); await p.getByLabel('Start time (HH:MM, 24 hour)', { exact: true }).fill('20:00'); await p.getByLabel('End time (HH:MM, 24 hour)', { exact: true }).fill('21:00');
  await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4000);
  await p.waitForTimeout(4000); await p.getByRole('tab', { name: 'Today' }).click(); await p.waitForTimeout(4000);
  await p.getByRole('button', { name: 'I cannot teach today' }).click(); await p.waitForTimeout(2000);
  console.log('S33 UI', await T(/[^\n]*(cannot teach|health|children|left|Cancel today|No message|classes)[^\n]*/gi)); await shot(p, 'cancel-reason-V4-S-33--01-unwell-view');
  const w = A.log.writes.length; await p.getByRole('button', { name: /Cancel today/i }).first().dblclick(); await p.waitForTimeout(5000);
  console.log('S33 writes', A.log.writes.slice(w)); console.log('S33 after', await T(/[^\n]*(cancel|Coach unavailable|notice|families|sent)[^\n]*/gi)); await shot(p, 'cancel-reason-V4-S-33--02-after-cancel');
  await toClasses(p); console.log('S33 list', await T(/[^\n]*(16:00|18:00|20:00|Cancelled|Scheduled|unavailable)[^\n]*/gi)); await shot(p, 'cancel-reason-V4-S-33--03-schedule-after');
});
console.log('FAILED', JSON.stringify(A.log.failed.slice(0, 8)), 'CONSOLE', JSON.stringify(A.log.console.slice(0, 4)));
await b.close();
