import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
const D = '/tmp/claude-0/s/934626150196/scratchpad/files/';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  await H.go(page, L, 'Students');
  await page.getByRole('button', { name: /Scan student list/ }).first().click(); await page.waitForTimeout(3000);
  R.push({ open: (await L.text(page)).slice(0, 1200), c: await L.controls(page) }); await L.shot(page, 'core-roster-scan-X-001--open', true);
  const fileInputs = await page.locator('input[type=file]').count(); R.push({ fileInputs });
  for (const f of ['photo.gif', 'empty.jpg', 'fake.jpg', 'big.png', 'blank.png']) {
    try {
      await page.locator('input[type=file]').first().setInputFiles(D + f); await page.waitForTimeout(f === 'blank.png' ? 15000 : 4000);
      const t = await L.text(page); R.push({ f, al: await page.getByRole('alert').allInnerTexts().catch(() => []), t: t.replace(/.*THE PEOPLE BEHIND YOUR TEACHING \| /, '').slice(0, 700), btns: (await L.controls(page)).buttons.slice(3, 14) });
      await L.shot(page, 'core-roster-scan-X-003--' + f.replace('.', '-'), true);
      await H.clean(page);
    } catch (e) { R.push({ f, err: String(e).slice(0, 200) }); }
  }
  return R;
};
