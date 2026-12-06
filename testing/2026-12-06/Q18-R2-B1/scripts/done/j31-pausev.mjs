import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  const seg = async (a, b = 500) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 500) : t.slice(i, i + b); };
  const F = 'First paused day in Q40 Clay (YYYY-MM-DD, blank = today)', T = 'Last paused day in Q40 Clay (YYYY-MM-DD, blank = until I resume)';
  const cases = [['abc', ''], ['2026-02-30', ''], ['2026-12-01', '2026-12-20'], ['2026-12-20', '2026-12-10'], ['2026-12-10', '2028-01-10'], ['2026-12-10', '2026-12-20']];
  for (const [f, t] of cases) {
    await H.clean(page);
    if (!(await page.getByLabel(F).count())) { await page.getByText('Pause', { exact: true }).first().click(); await page.waitForTimeout(1500); }
    await page.getByLabel(F).fill(f); await page.getByLabel(T).fill(t);
    await page.getByRole('button', { name: 'Confirm pause in Q40 Clay' }).dblclick(); await page.waitForTimeout(4000);
    R.push({ f, t, al: await page.getByRole('alert').allInnerTexts().catch(() => []), s: await seg('Enrolments', 450) });
    await L.shot(page, 'pause-resume-Q7-001--' + f + '_' + t);
  }
  return R;
};
