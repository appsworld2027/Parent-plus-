// W7 lane PERB, part 8: what the administrator and the assistant can finish.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, signIn, sql, watch } from './real';
const st = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', 'utf8')), A = `(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${st.owner}')`;
const mk = (p: Page, pre: string) => { const log = watch(p); let n = 0; return async (x: string, f: () => Promise<unknown>, w = 1300) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 180)); } await dump(p, `perb-${pre}${++n}-${x}`, w); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 600)); }; };
test('admin', async ({ page: p }) => {
  sql(`update batches set monthly_fee_paise=200000 where academy_id=${A}`); const s = mk(p, 'b'); await signIn(p, st.admin); await p.getByTestId('v6-today').waitFor();
  await s('fees', async () => { await b(p, 'Menu').click(); await b(p, /Fees/).click(); }); await s('paid', () => b(p, /^Confirm/).first().click(), 2000); await b(p, 'Back').first().click();
  await s('student', async () => { await b(p, /Students$/).last().click(); await b(p, '+ Add students').click(); await p.getByLabel('Student names').fill('Diya'); await b(p, 'Add these students').click(); await p.waitForTimeout(1500); await b(p, 'Add these students').click(); }, 2000);
  await s('attendance', async () => { await b(p, /Classes$/).last().click(); await b(p, 'Leave').click(); await b(p, /^Open Beginners/).first().click(); await b(p, /Attendance/).first().click(); await b(p, 'Absent').first().click(); await b(p, 'Done').click(); }, 2000);
  await s('feedback', async () => { await b(p, /Feedback$/).last().click(); await b(p, 'Whole group').click(); await p.getByLabel('Topic covered').fill('Shapes'); await b(p, 'Preview message').click(); });
});
test('assistant', async ({ page: p }) => {
  sql(`update class_sessions set starts_at=date_trunc('minute',now())-interval '5 min', ends_at=date_trunc('minute',now())+interval '40 min' where id=(select s.id from class_sessions s join batches b on b.id=s.batch_id where s.academy_id=${A} and b.name='Beginners' and s.starts_at>now() order by s.starts_at limit 1)`);
  const s = mk(p, 'c'); await signIn(p, `perb-asst${st.id}@example.test`); await s('home', async () => {}, 3000); await s('open', () => b(p, /^Open Beginners/).last().click());
  await s('mark', async () => { await b(p, /all present/i).click(); }); await s('save', () => b(p, /^Save/).first().click()); await s('again', async () => { await p.reload(); await p.waitForTimeout(2500); await b(p, /^Open Beginners/).last().click(); });
  for (const t of ['fee_invoices', 'students', 'observations', 'academies']) console.log(t, await p.evaluate(async x => { const k = Object.entries(sessionStorage).concat(Object.entries(localStorage)).map(e => e.join(' ')).join('\n').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/)?.[0]; return k ? 'token' : 'no plain token ' + x; }, t));
});
