// Lane RTB: sign-up doors, the two old messages, what stays after sign-out; staff page paint; fees and settings looks; ideas; page of a chess coach.
import { test } from '@playwright/test';
import { b, onboard, signIn, sql } from './real';
import { academyOf, buttons, keep, makeAccount, menu, phone, S, st, steps, tab } from './rtb';
const v = st(), ac = academyOf(v.owner);
test('doors and messages', async ({ browser }) => {
  test.setTimeout(150_000); const p = await phone(browser), s = steps(p, 'dr', 300); for (const u of ['/signup', '/coach/signup', '/login', '/parent/signup']) await s('u' + u.replace(/\//g, '-'), () => p.goto(u), 1500);
  await p.goto('/'); await b(p, /Get started/).click(); await s('parent-line', () => b(p, 'Parent').click(), 500); await s('parent-line2', undefined, 2600); console.log(p.url(), await buttons(p)); await s('coach-again', () => b(p, /Sign up as a Coach|^Coach$/).first().click(), 400);
  // messages: seen every 300 ms for four seconds after sign-up and after sign-in
  const seen = async (n: string) => { const all = new Set<string>(); for (let i = 0; i < 14; i++) { const t = await p.locator('body').innerText(); for (const w of ['Your account is ready', 'did not need confirming', 'is connected', 'Opening your classes', 'set up your academy now']) if (t.includes(w)) all.add(w); if (i === 1) await p.screenshot({ path: `${S}dr-${n}.png` }); await p.waitForTimeout(300); } console.log(n, 'messages:', [...all]); };
  const mail = `rtb-msg${Date.now().toString(36)}@example.test`; await p.goto('/'); await b(p, /Get started/).click(); await makeAccount(p, mail); await seen('after-signup'); await s('profile', undefined, 0);
  const q = await phone(browser); await signIn(q, v.owner); const all = new Set<string>(); for (let i = 0; i < 14; i++) { const t = await q.locator('body').innerText(); for (const w of ['is connected', 'Opening your classes', 'Your account']) if (t.includes(w)) all.add(w); if (i === 3) await q.screenshot({ path: `${S}dr-after-signin.png` }); await q.waitForTimeout(300); } console.log('after sign-in messages:', [...all]);
  const w = steps(q, 'pt', 200); await menu(q, /Academy/); await b(q, /^Meera Rao/).click(); await q.waitForTimeout(1800); await q.getByText('Assistants', { exact: true }).first().scrollIntoViewIfNeeded(); await w('assistants', undefined, 2500);
});
test('signed out leaves nothing', async ({ browser }) => {
  test.setTimeout(150_000); const p = await phone(browser), s = steps(p, 'lo', 200), mail = `rtb-bela${Date.now().toString(36)}@example.test`; keep({ chess: mail });
  await onboard(p, { email: mail, name: 'Bela Iyer', call: 'Bela Ma’am', gender: 'Female', subjects: [], week: 'Mon Wed Fri 4pm Chess Juniors' }, async n => { if (n === 'profile') { await b(p, '+ Other').click().catch(async () => { await p.getByRole('checkbox', { name: '+ Other' }).click(); }); await p.waitForTimeout(500); const c = p.getByRole('checkbox', { name: 'Chess', exact: true }).or(b(p, 'Chess')); if (await c.count()) await c.first().click(); else console.log('OTHER', await buttons(p)); await p.waitForTimeout(300); } if (n === 'snapshot') { await p.waitForTimeout(600); await p.screenshot({ path: `${S}lo-snapshot.png` }); console.log('SNAP', (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 700)); } });
  const keys = () => p.evaluate(() => [...Object.entries(sessionStorage), ...Object.entries(localStorage)].map(([k, x]) => `${k}=${String(x).slice(0, 110)}`)); console.log('IN', (await keys()).length); await menu(p, /Settings/); await s('out', () => b(p, 'Sign out').click(), 2500); console.log('OUT', await keys());
  const all = (await p.evaluate(() => JSON.stringify([Object.entries(sessionStorage), Object.entries(localStorage)]))); console.log('names left:', ['Bela', 'Chess', 'Iyer', 'Juniors', mail.slice(0, 12)].filter(x => all.includes(x)));
  await b(p, /Get started/).click(); await makeAccount(p, `rtb-next${Date.now().toString(36)}@example.test`); await p.getByTestId('v6-profile').waitFor(); await p.waitForTimeout(800); console.log('next name', JSON.stringify(await p.getByLabel('Name', { exact: true }).inputValue()), 'picked', await p.locator('[role=checkbox][aria-checked=true]').count());
});
test('fees and settings looks', async ({ browser }) => {
  test.setTimeout(200_000); sql(`update batches set monthly_fee_paise=200000 where academy_id='${ac}'`); const p = await phone(browser), s = steps(p, 'fee', 420); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await s('list', () => menu(p, /Fees/), 1500); await s('paid', () => b(p, /^Confirm/).first().click(), 1800); await s('one', () => b(p, /^Open /).first().click(), 1800); console.log(await buttons(p)); await s('one-back', () => b(p, 'Back').first().click(), 900);
  await s('records', () => b(p, /fee records|Open/).last().click(), 1800); console.log(await buttons(p));
});
