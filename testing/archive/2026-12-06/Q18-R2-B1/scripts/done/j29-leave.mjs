import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  const seg = async (a, b = 700) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 500) : t.slice(i, i + b); };
  await page.getByRole('button', { name: 'Leave this batch' }).nth(1).click(); await page.waitForTimeout(2000);
  R.push({ form: await seg('Enrolments', 1200), c: await L.controls(page) }); await L.shot(page, 'leave-one-batch-X-002--form', true);
  const inp = page.locator('input').filter({ visible: true });
  const lbls = (await L.controls(page)).inputs; const dateLbl = lbls.find(l => /date|YYYY/i.test(l || '')) || lbls[0];
  R.push({ dateLbl });
  for (const d of ['', 'abc', '2026-02-30', '2026-12-05', '2026-12-31']) {
    await page.getByLabel(dateLbl).fill(d);
    const b = page.getByRole('button', { name: /Confirm|Review|End|Save/ }).filter({ hasNotText: 'safety' });
    const names = await b.allInnerTexts();
    await b.first().click(); await page.waitForTimeout(3000);
    const c = page.getByRole('button', { name: /Confirm/ }); const cn = await c.allInnerTexts();
    if (d === '2026-12-31' && (await c.count())) { await c.first().click(); await page.waitForTimeout(4000); }
    R.push({ d, names, cn, al: await page.getByRole('alert').allInnerTexts().catch(() => []), s: await seg('Enrolments', 700) });
    await L.shot(page, 'leave-one-batch-SC-004--' + (d || 'blank'));
    await H.clean(page);
    if (!(await page.getByLabel(dateLbl).count())) break;
  }
  await L.shot(page, 'leave-one-batch-SC-003--after', true);
  return R;
};
