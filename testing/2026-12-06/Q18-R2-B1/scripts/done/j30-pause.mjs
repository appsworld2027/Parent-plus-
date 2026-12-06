import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  const seg = async (a, b = 700) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 500) : t.slice(i, i + b); };
  await page.getByText('Pause', { exact: true }).first().click(); await page.waitForTimeout(2000);
  const c = await L.controls(page); R.push({ form: await seg('Enrolments', 900), c }); await L.shot(page, 'pause-resume-Q7-001--form', true);
  const ins = c.inputs.filter(l => /pause|date|YYYY|until|from|start|end/i.test(l || ''));
  R.push({ ins });
  return R;
};
