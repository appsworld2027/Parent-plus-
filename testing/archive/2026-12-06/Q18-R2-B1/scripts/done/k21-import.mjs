import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  R.vals = []; for (let i = 1; i <= 4; i++) R.vals.push([await page.getByLabel('Student name row ' + i).inputValue(), await page.getByLabel('Age row ' + i).inputValue()]);
  R.checks = await page.getByRole('checkbox').evaluateAll(es => es.map(e => [e.getAttribute('aria-label') || e.innerText, e.getAttribute('aria-checked') || e.checked]));
  // deselect student 2
  const cb = page.getByRole('checkbox').nth(1); if (await cb.count()) await cb.click();
  await page.waitForTimeout(800); R.sel = (await L.text(page)).match(/\d+ selected[^|]*/)?.[0];
  await page.getByRole('button', { name: /Review import/ }).click(); await page.waitForTimeout(3000);
  R.review2 = (await L.text(page)).replace(/.*BATCH → PHOTO → REVIEW → SAVE \| /, '').slice(0, 1500); R.c = (await L.controls(page)).buttons;
  await L.shot(page, 'core-roster-scan-X-040--existing-match', true);
  return R;
};
