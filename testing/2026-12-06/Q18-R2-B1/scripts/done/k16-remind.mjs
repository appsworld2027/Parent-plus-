import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.reload(page); await page.waitForTimeout(3000);
  R.today = (await L.text(page)).match(/Needs you.{0,200}/)?.[0]; await L.shot(page, 'needs-you-fees-overdue-X-009--one-item', true);
  await H.go(page, L, 'Fees'); await page.getByRole('button', { name: 'Overdue · all months' }).click(); await page.waitForTimeout(3000);
  await page.getByText('Ria Test').first().click(); await page.waitForTimeout(3500);
  const pops = []; page.context().on('page', p => pops.push(p));
  await page.getByRole('button', { name: 'Remind parent on WhatsApp' }).click(); await page.waitForTimeout(3000);
  const t = await L.text(page); const i = t.indexOf('Ria Test · 2026-11'); R.after = t.slice(i, i + 900); R.c = (await L.controls(page)).buttons;
  await L.shot(page, 'fee-reminders-X-002-V2--preview', true);
  R.links = await page.locator('a').evaluateAll(es => es.map(e => e.href).filter(h => /wa\.me|whatsapp/.test(h)));
  R.pops = pops.map(p => p.url());
  return R;
};
