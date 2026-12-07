// Clean repro: correction lost response then retry; timings; stored truth; then two devices on a fresh class.
import { shot, text, toClasses, jump, step } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs?v=2';
export default async function ({ signIn }) {
  const A = await signIn(); const p = A.page;
  const T = async (re, pg = p) => JSON.stringify(((await text(pg)).match(re) || []).slice(0, 10));
  async function openCls(pg, c) { await jump(pg, '2026-12-06'); await pg.getByRole('button', { name: c }).click(); await pg.getByRole('button', { name: 'Save attendance to class' }).waitFor({ timeout: 30000 }); await pg.waitForTimeout(2500); }
  await step(p, 'truth-before', async () => {
    await openCls(p, 'Attendance for Clay Q39 at 10:00'); await p.getByRole('button', { name: 'View attendance history' }).click(); await p.waitForTimeout(4000);
    console.log('TRUTH 10:00', await T(/[^\n]*(→|marked Present|marked Absent|marked Excused|marked Late)[^\n]*/g)); console.log('CHECKED', JSON.stringify(await p.getByRole('radio', { checked: true }).evaluateAll(es => es.map(e => e.getAttribute('aria-label')))));
    await shot(p, 'attendance-correction-X-015--03-history-after-lost-response');
  });
  await step(p, 'lost-12', async () => {
    const B = await signIn(); const q = B.page; await openCls(q, 'Attendance for Clay Q39 at 12:00');
    for (const n of ['Aarav', 'Kiara', 'Ria']) await q.getByRole('radio', { name: n + ' Test: present' }).click();
    await q.getByRole('button', { name: 'Save attendance to class' }).click(); await q.waitForTimeout(4000);
    await q.getByRole('radio', { name: 'Kiara Test: absent' }).click(); await q.getByLabel('Reason for the correction').fill('Lost response check (fictional)');
    await q.route('**/rpc/correct_class_attendance', async r => { await r.fetch(); await r.abort('failed'); });
    let t = Date.now(); await q.getByRole('button', { name: /Save correction with reason/ }).click();
    await q.getByText(/was not saved|Correction saved/).first().waitFor({ timeout: 40000 }).catch(() => {}); console.log('LOST1 ms', Date.now() - t, await T(/[^\n]*(not saved|Correction saved|Reference)[^\n]*/g, q));
    await q.unroute('**/rpc/correct_class_attendance'); await shot(q, 'attendance-correction-X-015--04-lost-response-12');
    t = Date.now(); const w = B.log.writes.length; await q.getByRole('button', { name: /Save correction with reason/ }).click();
    for (let i = 0; i < 12; i++) { await q.waitForTimeout(5000); const s = await T(/[^\n]*(not saved|Correction saved|changed|Reference|Saving correction|Reopen|already)[^\n]*/g, q); if (!/Saving correction/.test(s)) { console.log('RETRY settled ms', Date.now() - t, s); break; } if (i === 11) console.log('RETRY still saving after 60 s', s); }
    console.log('RETRY writes', JSON.stringify(B.log.writes.slice(w)), 'failed', JSON.stringify(B.log.failed.slice(-4))); await shot(q, 'attendance-correction-X-015--05-retry-outcome');
    await B.ctx.close();
    const C = await signIn(); await openCls(C.page, 'Attendance for Clay Q39 at 12:00'); await C.page.getByRole('button', { name: 'View attendance history' }).click(); await C.page.waitForTimeout(4000);
    console.log('TRUTH 12:00', await T(/[^\n]*(→|Lost response)[^\n]*/g, C.page)); await shot(C.page, 'attendance-correction-X-015--06-stored-truth-12'); await C.ctx.close();
  });
  await step(p, 'two-dev-14', async () => {
    const B = await signIn(); const q = B.page; const C = await signIn(); const r = C.page;
    await openCls(q, 'Attendance for Clay Q39 at 14:00'); await openCls(r, 'Attendance for Clay Q39 at 14:00');
    console.log('14 state', await T(/[^\n]*(marked|draft)[^\n]*/g, q));
    await q.getByRole('radio', { name: 'Ria Test: present' }).click(); await q.getByLabel('Reason for the correction').fill("Zoë O'Neil-D’Souza");
    await r.getByRole('radio', { name: 'Ria Test: absent' }).click(); await r.getByLabel('Reason for the correction').fill('<script>alert(1)</script>');
    await Promise.all([q.getByRole('button', { name: /Save correction with reason/ }).click(), r.getByRole('button', { name: /Save correction with reason/ }).click()]);
    await q.waitForTimeout(10000);
    console.log('2DEV B', await T(/[^\n]*(Correction saved|not saved|changed|Reopen|Reference)[^\n]*/g, q)); console.log('2DEV C', await T(/[^\n]*(Correction saved|not saved|changed|Reopen|Reference)[^\n]*/g, r));
    await shot(q, 'attendance-correction-X-029--04-device-1'); await shot(r, 'attendance-correction-X-029--05-device-2'); await B.ctx.close(); await C.ctx.close();
    await openCls(p, 'Attendance for Clay Q39 at 14:00'); await p.getByRole('button', { name: 'View attendance history' }).click(); await p.waitForTimeout(4000);
    console.log('2DEV TRUTH', await T(/[^\n]*(Ria Test|Zoë|script)[^\n]*/g)); await shot(p, 'attendance-correction-X-029--06-stored-truth');
  });
  await A.ctx.close();
}
