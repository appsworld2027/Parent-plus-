import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {}; await H.clean(page);
  const seg = async (a, b = 1200) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 300) : t.slice(i, i + b); };
  await page.getByTestId('fee-receipt').getByRole('button', { name: 'View receipt' }).click(); await page.waitForTimeout(2000);
  R.receipt = await seg('Receipts'); R.rc = (await L.controls(page)).buttons; await L.shot(page, 'fee-receipts-X-002--receipt', true);
  R.links = await page.locator('a').evaluateAll(es => es.map(e => e.href).filter(h => /wa\.me|whatsapp/.test(h)));
  const wa = page.getByRole('button', { name: /WhatsApp/ }).filter({ hasNotText: 'Remind' });
  if (await wa.count()) { await wa.last().click(); await page.waitForTimeout(2000); R.wa = await seg('Receipts', 1500); await L.shot(page, 'fee-receipts-SC-012--no-phone', true); }
  const sh = page.getByRole('button', { name: /^Share/ }); if (await sh.count()) { await sh.first().click(); await page.waitForTimeout(2000); R.share = await seg('Receipts', 1500); await L.shot(page, 'fee-receipts-SC-010--share', true); }
  const hide = page.getByRole('button', { name: /Hide receipt/ }); if (await hide.count()) { await hide.first().click(); await page.waitForTimeout(1500); R.hidden = await seg('Receipts', 400); await L.shot(page, 'fee-receipts-SC-009--hidden'); }
  // void with live receipt
  await page.getByLabel('Reason (required)').fill('Q40 void attempt with live receipt');
  await page.getByRole('button', { name: 'Void invoice' }).click(); await page.waitForTimeout(3000);
  R.voidLive = await seg('Corrections', 500); R.voidAl = await page.getByRole('alert').allInnerTexts(); await L.shot(page, 'core-fees-X-043--void-live-refused', true);
  const conf = page.getByRole('button', { name: /Confirm/ }); R.voidConfirm = await conf.allInnerTexts();
  if (await conf.count()) { await conf.first().click(); await page.waitForTimeout(4000); R.voidLive2 = await seg('Corrections', 500); R.voidAl2 = await page.getByRole('alert').allInnerTexts(); }
  await H.clean(page);
  // reverse without reason
  await page.getByRole('button', { name: 'Reverse' }).first().click(); await page.waitForTimeout(2000);
  R.revForm = await seg('Receipts', 900); R.revc = await L.controls(page);
  await L.shot(page, 'fees-v3-SC-009--reverse-form', true);
  return R;
};
