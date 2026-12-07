export default async ({ L, accounts, browser }) => {
  const page = accounts.coach.page; const R = {};
  const popups = []; page.context().on('page', p => popups.push(p.url()));
  await page.getByRole('button', { name: 'Remind parent on WhatsApp' }).click(); await page.waitForTimeout(3000);
  R.a = (await L.text(page)).replace(/.*Kiara Test · 2026-11/, 'Kiara Test · 2026-11').slice(0, 1500); R.c = await L.controls(page);
  R.links = await page.locator('a').evaluateAll(es => es.map(e => e.href).filter(h => /wa\.me|whatsapp/.test(h)));
  await L.shot(page, 'fee-reminders-SC-007--no-phone', true);
  R.popups = popups;
  return R;
};
