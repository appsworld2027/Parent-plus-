// W7 lane PERB, part 6: opened bad links, two academies on one account, an administrator, an assistant.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { PASS, b, dump, signIn, sql, watch } from './real';
const F = '/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', st = JSON.parse(readFileSync(F, 'utf8'));
const mk = (pre: string, page: Page) => { const log = watch(page); let n = 0; return async (x: string, f: () => Promise<unknown> = async () => {}, w = 1300) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 200)); } const o = await dump(page, `perb-${pre}${String(++n).padStart(2, '0')}-${x}`, w); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 600)); return o; }; };
const signUp = async (p: Page, email: string) => { await b(p, 'Create account').click(); await p.getByLabel('Email', { exact: true }).fill(email); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click(); };
const ownerStaff = async (o: Page) => { await signIn(o, st.owner); await o.getByTestId('v6-today').waitFor(); await b(o, 'Menu').click(); await b(o, /Academy/).click(); await b(o, /Meera Rao/).click(); await b(o, 'Create invite link').first().waitFor(); };
test('links and two academies', async ({ browser }) => {
  const c = await (await browser.newContext()).newPage(), o = await (await browser.newContext()).newPage(), s = mk('x', c);
  await ownerStaff(o); await b(o, `Change ${st.arjun}`).click(); await o.getByRole('checkbox', { name: 'Batch Advanced' }).first().click(); await b(o, 'Save role').click(); await o.getByText('Role changed.').waitFor(); await o.screenshot({ path: '/tmp/claude-0/s/088294314898/scratchpad/shots/perb-assign.png' });
  await signIn(c, st.arjun); await c.getByTestId('v6-today').waitFor();
  for (const [k, l] of [['used', st.neha], ['revoked', st.revoked], ['expired', st.expired], ['others', st.named], ['wrong', '/?coach_invite=' + 'b'.repeat(64)]] as const) { await c.goto(l); const r = await s('bad-' + k); if (k === 'used') await b(c, 'Close').click(); else await b(c, 'Close').click(); void r; }
  await c.goto(st.link); await s('own-coach-invite'); await s('accept', () => b(c, /Accept/).click()); await s('role', () => b(c, 'Looks right').click()); await s('profile', () => b(c, 'Continue').click()); await s('assigned', () => b(c, 'Set up my space').click(), 5000);
  await s('built', () => b(c, /profile is ready/).click({ timeout: 9000 })); await s('good', () => b(c, /Looks good/).click()); await s('today', () => b(c, 'Continue to Today').click(), 2000);
  await s('classes', () => b(c, /Classes$/).last().click()); await s('menu', () => b(c, 'Menu').click()); await s('academy', () => b(c, /Academy/).click());
  console.log('DB', sql(`select a.name,s.role,cardinality(s.batch_ids) from academy_staff s join academies a on a.id=s.academy_id join auth.users u on u.id=s.user_id where u.email='${st.arjun}' and s.revoked_at is null`), sql(`select name from academies a join auth.users u on u.id=a.owner_id where u.email='${st.arjun}'`));
});
test('administrator', async ({ browser }) => {
  const c = await (await browser.newContext()).newPage(), o = await (await browser.newContext()).newPage(), s = mk('a', c), mail = `perb-rahul${st.id}@example.test`;
  await c.goto(st.named); if (await c.getByLabel('Confirm password').count()) await b(c, 'Sign in').click(); await c.getByLabel('Email', { exact: true }).fill(mail); await c.getByLabel('Password', { exact: true }).fill(PASS); await b(c, 'Sign in').click(); await s('profile', undefined, 2500);
  if (await c.getByTestId('v6-profile').count()) { await c.getByRole('checkbox', { name: 'Football', exact: true }).click(); await b(c, 'Continue').click(); await b(c, 'Set up my space').click(); await b(c, /profile is ready/).click({ timeout: 15000 }); await b(c, 'Skip to Today').click(); }
  await c.getByTestId('v6-today').waitFor(); await s('coach-today', undefined, 2000);
  await ownerStaff(o); await b(o, `Change ${mail}`).click(); await o.getByRole('radio', { name: 'Role Admin' }).click(); await b(o, 'Save role').click(); await o.getByText('Role changed.').waitFor();
  await c.reload(); await s('admin-today', undefined, 2500); await s('menu', () => b(c, 'Menu').click()); await s('fees', () => b(c, /Fees/).click()); await b(c, 'Back').first().click(); await s('academy', () => b(c, /Academy/).click()); await b(c, 'Back').first().click(); await s('page', () => b(c, /Your page/).click()); await b(c, 'Back').first().click();
  await s('students', () => b(c, /Students$/).last().click()); await s('add', async () => { await b(c, /Add students/).click(); await c.getByLabel('Student names').fill('Diya'); await b(c, 'Add these students').click(); }, 2000); await s('classes', () => b(c, /Classes$/).last().click());
  writeFileSync(F, JSON.stringify({ ...JSON.parse(readFileSync(F, 'utf8')), admin: mail }, null, 1));
});
test('assistant', async ({ browser }) => {
  const c = await (await browser.newContext()).newPage(), s = mk('s', c), mail = `perb-asst${st.id}@example.test`;
  await c.goto(st.asst); await s('open'); if (await b(c, /Get started/).count()) await b(c, /Get started/).click(); else await b(c, 'Create account').click(); await c.getByLabel('Email', { exact: true }).fill(mail); await c.getByLabel('Password', { exact: true }).fill(PASS); await c.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(c, 'Create account').click(); await s('home', undefined, 3000);
});
