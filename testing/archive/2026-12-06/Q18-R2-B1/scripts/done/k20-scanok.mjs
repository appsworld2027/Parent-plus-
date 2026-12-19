import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
const D = '/tmp/claude-0/s/934626150196/scratchpad/files/';
export default async ({ L, accounts, newCtx }) => {
  const R = {};
  const { context, page: p2 } = await newCtx({ width: 700, height: 500 });
  await p2.setContent('<body style="background:#fff;font:28px Arial;padding:30px"><b>Name&nbsp;&nbsp;&nbsp;Age</b><br>1. Meera Test&nbsp;&nbsp;7<br>2. Kabir Test&nbsp;&nbsp;8<br>3. आरव शर्मा&nbsp;&nbsp;6<br>4. Ria Test&nbsp;&nbsp;9</body>');
  await p2.screenshot({ path: D + 'register.png' }); await context.close();
  const page = accounts.coach.page;
  const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 10000 }), page.getByRole('button', { name: 'Take or choose register photo' }).click()]);
  await fc.setFiles(D + 'register.png'); await page.waitForTimeout(20000);
  const t = await L.text(page); R.review = t.replace(/.*BATCH → PHOTO → REVIEW → SAVE \| /, '').slice(0, 2500); R.c = await L.controls(page);
  await L.shot(page, 'core-roster-scan-X-002--review', true);
  return R;
};
