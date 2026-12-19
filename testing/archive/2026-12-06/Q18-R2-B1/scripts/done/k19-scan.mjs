import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
const D = '/tmp/claude-0/s/934626150196/scratchpad/files/';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  const sel = page.getByLabel('Batch for these students'); await sel.selectOption({ label: 'Q40 Pots' }).catch(e => R.push({ selErr: String(e).slice(0, 120) }));
  for (const f of ['photo.gif', 'empty.jpg', 'fake.jpg', 'big.png', 'blank.png']) {
    try {
      const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 10000 }), page.getByRole('button', { name: 'Take or choose register photo' }).click()]);
      await fc.setFiles(D + f); await page.waitForTimeout(f === 'blank.png' ? 20000 : 5000);
      const t = await L.text(page); R.push({ f, al: await page.getByRole('alert').allInnerTexts().catch(() => []), t: t.replace(/.*BATCH → PHOTO → REVIEW → SAVE \| /, '').slice(0, 900) });
      await L.shot(page, 'core-roster-scan-X-003--' + f.replace('.', '-'), true);
      await H.clean(page);
    } catch (e) { R.push({ f, err: String(e).slice(0, 200), t: (await L.text(page)).slice(0, 600) }); }
  }
  return R;
};
