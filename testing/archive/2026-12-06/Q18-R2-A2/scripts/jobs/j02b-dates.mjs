import { shot, text, toClasses, jump, BASE } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page;
  const cases = [
    ['core-classes-attendance-X-008--02-start-2359', { date: '2026-12-29', start: '23:59', endDate: '2026-12-30', end: '00:30' }],
    ['core-classes-attendance-X-008--03-start-1630', { date: '2026-12-29', start: '16:30', end: '17:30' }],
    ['core-classes-attendance-X-005--01-date-leap-2028', { date: '2028-02-29', start: '16:30', end: '17:30' }],
    ['core-classes-attendance-X-005--02-date-2000', { date: '2000-01-01', start: '16:30', end: '17:30' }],
    ['core-classes-attendance-X-005--03-date-2100', { date: '2100-12-31', start: '16:30', end: '17:30' }],
    ['core-classes-attendance-X-009--03-date-1999', { date: '1999-12-31', start: '16:30', end: '17:30' }],
    ['core-classes-attendance-X-009--04-date-2101', { date: '2101-01-01', start: '16:30', end: '17:30' }],
    ['core-classes-attendance-X-009--05-date-20270229', { date: '2027-02-29', start: '16:30', end: '17:30' }],
    ['core-classes-attendance-X-009--06-start-2400', { date: '2026-12-28', start: '24:00', end: '17:30' }],
    ['core-classes-attendance-X-009--07-start-1660', { date: '2026-12-28', start: '16:60', end: '17:30' }],
    ['core-classes-attendance-X-009--08-start-430pm', { date: '2026-12-28', start: '4.30pm', end: '17:30' }],
  ];
  for (const [tag, v] of cases) {
    try {
      await p.goto(BASE); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(1500);
      await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor();
      const res = {};
      for (const [l, x] of [['Start date (YYYY-MM-DD)', v.date], ['Start time (HH:MM, 24 hour)', v.start], ['End date (YYYY-MM-DD)', v.endDate], ['End time (HH:MM, 24 hour)', v.end]]) {
        if (x == null) continue; const el = p.getByLabel(l, { exact: true }); if (!await el.count()) { res[l] = 'NO FIELD'; continue; }
        await el.fill(x, { timeout: 5000 }).then(() => res[l] = 'ok').catch(e => res[l] = 'REFUSED ' + String(e).split('\n')[0].slice(0, 60));
        res[l] += ' value=' + await el.inputValue();
      }
      const w = A.log.writes.length; await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4000);
      const t = await text(p); console.log('CASE', tag, JSON.stringify(res), '| writes', JSON.stringify(A.log.writes.slice(w)), '| msgs', JSON.stringify((t.match(/[^\n]*(saved|could not|must|Enter|valid|between|past|refused|after)[^\n]*/g) || []).slice(0, 4)));
      await shot(p, tag);
    } catch (e) { console.log('CASEFAIL', tag, String(e).split('\n')[0]); }
  }
  for (const d of ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-31', '2026-12-27']) { await jump(p, d); const t = await text(p); const i = t.indexOf('Clay'); console.log('LIST', d, t.slice(Math.max(0, i - 40), i + 700).replace(/\n/g, ' | ')); await shot(p, 'Q39-list-' + d); }
  await A.ctx.close();
}
