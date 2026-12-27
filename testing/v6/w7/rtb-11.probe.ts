// Lane RTB: the Parent choice on Create account; every kept fee screen and settings part; ideas kept and found again; the chess coach's page as a parent reads it.
import { test } from '@playwright/test';
import { b, signIn, sql } from './real';
import { academyOf, buttons, keep, menu, phone, S, st, steps, tab } from './rtb';
import { publishPage } from './real';
const v = st(), ac = academyOf(v.owner);
test('parent choice', async ({ browser }) => {
  const p = await phone(browser), s = steps(p, 'pl', 300); await p.goto('/'); await b(p, /Get started/).click(); await s('tapped', () => b(p, 'Sign up as a Parent').click(), 400); console.log(p.url(), await buttons(p)); await s('after', undefined, 3000); await p.getByLabel('Email', { exact: true }).fill('a@example.test'); await s('twice', () => b(p, 'Sign up as a Parent').click(), 400); await s('signin', () => b(p, 'Sign in').click(), 600); console.log(await buttons(p));
});
test('six fee screens', async ({ browser }) => {
  test.setTimeout(200_000); const p = await phone(browser), s = steps(p, 'six', 260); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await menu(p, /Fees/); await p.waitForTimeout(1000); const rec = async () => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await menu(p, /Fees/); await p.waitForTimeout(1200); await p.getByRole('button', { name: /records/i }).last().click(); await p.waitForTimeout(1500); };
  for (const [n, x] of [['record', /^Record fee for Kabir/], ['invoices', 'Create monthly invoices'], ['plan', 'Fee plan'], ['recon', 'Reconciliation'], ['invoice', /^Open invoice for Aarav/]] as const) { await rec(); await s(n, () => b(p, x).first().click(), 1500); await p.screenshot({ path: `${S}six-${n}-full.png`, fullPage: true }); await s(n + '-back', () => b(p, 'Back').first().click(), 700); }
  for (const x of [/class reminders/, /message us/, /only see what you approve/]) { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await menu(p, /Settings/); const n = 'set-' + x.source.slice(0, 5); await s(n, () => b(p, x).click(), 1500); await p.mouse.move(195, 500); await p.mouse.wheel(0, 700); await s(n + '-low', undefined, 600); }
});
test('ideas', async ({ browser }) => {
  const p = await phone(browser), s = steps(p, 'id', 700); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); await s('ideas', async () => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); await b(p, /Ideas/).first().click(); }, 1200); console.log(await buttons(p));
});
test('chess page', async ({ browser }) => {
  test.setTimeout(150_000); const p = await phone(browser), s = steps(p, 'ch', 700); await signIn(p, v.chess); await p.getByTestId('v6-today').waitFor(); await s('page', () => menu(p, /Your page/), 1800); await s('publish', () => publishPage(p), 2500); console.log(await buttons(p));
  const tok = sql(`select c.token,c.slug,c.about,c.age_group,c.area,c.status from coach_pages c join auth.users u on u.id=c.user_id where u.email='${v.chess}'`); console.log('PAGE', tok); const url = '/c/' + (tok[0]?.split('\t')[1] || tok[0]?.split('\t')[0]); keep({ chessUrl: url }); const g = await phone(browser), t = steps(g, 'chg', 900); await t('guest', () => g.goto(url), 2500); await g.screenshot({ path: `${S}chg-full.png`, fullPage: true });
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await menu(p, /Your page/); await p.waitForTimeout(1200); await s('details', () => b(p, /Correct what parents read/).click(), 1000); console.log(await buttons(p));
});
