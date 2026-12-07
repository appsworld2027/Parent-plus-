// Create classes with TEST_DATA values (location, instructor, date, time), invalid values, double-tap save, reload check.
import { shot, text, toClasses, jump, buttons } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page; console.log('signin ms', A.signinMs);
  const dialogs = []; p.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
  async function form(v) {
    await p.goto((await import('/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs')).BASE); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(1200);
    await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor();
    const set = async (l, x) => { if (x == null) return; const el = p.getByLabel(l, { exact: true }); await el.fill(x).catch(async e => { console.log('FILL-REFUSED', l, JSON.stringify(x), String(e).split('\n')[0].slice(0, 120)); }); };
    await set('Start date (YYYY-MM-DD)', v.date); await set('Start time (HH:MM, 24 hour)', v.start); await set('End time (HH:MM, 24 hour)', v.end);
    await set('Class room or location', v.loc); await set("Instructor for this class (optional, leave blank to use the batch's)", v.ins);
    const vals = {}; for (const l of ['Start date (YYYY-MM-DD)', 'Start time (HH:MM, 24 hour)', 'Class room or location', "Instructor for this class (optional, leave blank to use the batch's)"]) vals[l.split(' ')[0] + l.split(' ')[1]] = (await p.getByLabel(l, { exact: true }).inputValue().catch(() => '?'));
    console.log('FORM VALUES', JSON.stringify(vals).slice(0, 400));
  }
  async function save(tag, dbl = false) {
    const w = A.log.writes.length; const b = p.getByRole('button', { name: 'Save class' });
    if (dbl) await b.dblclick(); else await b.click();
    await p.waitForTimeout(4500);
    const t = await text(p); const msgs = (t.match(/[^\n]*(saved|Saved|could not|must|Enter|valid|Choose|between|past|refused|characters|already|overlap|clash|failed)[^\n]*/g) || []).slice(0, 6);
    console.log('SAVE', tag, '| writes', JSON.stringify(A.log.writes.slice(w)), '| msgs', JSON.stringify(msgs));
    await shot(p, tag);
  }
  const A100 = 'a'.repeat(100), A101 = 'a'.repeat(101);
  const cases = [
    ['core-classes-attendance-X-011--01-loc-test-room', { date: '2026-12-06', start: '10:00', end: '11:00', loc: 'Test Room', ins: 'Test Coach Meera (fictional)' }],
    ['core-classes-attendance-X-011--02-loc-unicode', { date: '2026-12-06', start: '12:00', end: '13:00', loc: 'आरव शर्मा', ins: "Zoë O'Neil-D’Souza" }],
    ['core-classes-attendance-X-010--01-loc-1char', { date: '2026-12-06', start: '14:00', end: '15:00', loc: 'a', ins: 'a' }],
    ['core-classes-attendance-X-010--02-loc-100', { date: '2026-12-31', start: '18:00', end: '19:00', loc: A100, ins: A100 }],
    ['core-classes-attendance-X-009--01-loc-101', { date: '2026-12-13', start: '17:00', end: '18:00', loc: A101, ins: A101 }],
    ['core-classes-attendance-X-009--02-loc-probe', { date: '2026-12-20', start: '17:00', end: '18:00', loc: '<img src=x onerror=alert(1)>', ins: '<script>alert(1)</script>' }],
    ['core-classes-attendance-X-008--01-start-0000', { date: '2026-12-27', start: '00:00', end: '01:00', loc: '  Test Room  ', ins: '' }],
  ];
  for (const [tag, v] of cases) { try { await form(v); await save(tag); } catch (e) { console.log('CASEFAIL', tag, String(e).split('\n')[0]); await shot(p, tag + '--fail').catch(() => {}); } }
  try { await form({ date: '2026-12-19', start: '17:00', end: '18:00', loc: 'Studio dbl', ins: 'Double Tap Coach' }); await save('class-instructor-X-012--01-double-tap-save', true); } catch (e) { console.log('DBL FAIL', String(e).split('\n')[0]); }
  for (const d of ['2026-12-19']) {
    try { await jump(p, d); const t = await text(p); const i = t.indexOf('Clay'); console.log('LIST', d, t.slice(Math.max(0, i - 60), i + 900).replace(/\n/g, ' | ')); await shot(p, 'Q39-list-' + d); } catch (e) { console.log('JUMPFAIL', d, String(e).split('\n')[0]); }
  }
  console.log('DIALOGS', JSON.stringify(dialogs)); console.log('LOG', JSON.stringify({ f: A.log.failed.slice(0, 10), c: A.log.console.slice(0, 6) }));
  await A.ctx.close();
}
