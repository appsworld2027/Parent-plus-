// Lane TYP, part 1b: academy owner, invited coach, administrator and assistant, joined by real invite links (01-PRODUCT-SPEC section 2, V6-PER-02, 09, 10, 11).
import { test, type Page } from '@playwright/test';
import { PASS, b, onboard, sql, watch } from './real';
import { DIR, add, course, enrol, home, keep, own, read, tour } from './typ-kit';
const id = Date.now().toString(36);
const signUp = async (p: Page, email: string) => { if (await b(p, /Get started/).count()) await b(p, /Get started/).click(); if (!await p.getByLabel('Confirm password', { exact: true }).count()) await b(p, 'Create account').first().click(); await p.getByLabel('Email', { exact: true }).fill(email); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click(); };
test('academy', async ({ browser }) => {
  test.setTimeout(560_000); const ctx = () => browser.newContext({ viewport: { width: 390, height: 812 } }), o = await (await ctx()).newPage(), email = `typ-p9-${id}@example.test`, log = watch(o);
  await onboard(o, { email, name: 'Usha Bhat', gender: 'Female', week: 'Tue Thu 4pm Beginners\nTue Thu 5pm Intermediate\nWed Sat 6pm Advanced' }); await home(o); await add(o, ['Aditi', 'Farhan', 'Leela']); const [ac] = own(email); enrol(ac); await home(o); await course(o);
  await b(o, 'Menu').click(); await b(o, /Academy/).click(); await b(o, /Usha Bhat/).click(); await b(o, 'Create invite link').first().waitFor();
  const make = async (name: string, cls: string) => { await o.getByLabel('Coach name').fill(name); await o.getByRole('checkbox', { name: `Class ${cls}` }).click(); await b(o, 'Create invite link').first().click(); const f = o.getByLabel('Invite link', { exact: true }).first(); await f.waitFor(); const v = await f.inputValue(); await b(o, 'Hide link').first().click(); return v; };
  const p2 = await make('Reema Paul', 'Beginners'), p10 = await make('Sanjana Das', 'Beginners'); await o.getByRole('checkbox', { name: 'Batch Beginners' }).click(); await b(o, 'Create invite link').last().click(); await o.waitForTimeout(1300);
  const asst = (await o.locator('input').evaluateAll(xs => xs.map(x => (x as HTMLInputElement).value))).find(v => v.includes('assistant_invite')) ?? '';
  for (const [k, link] of [['p2', p2], ['p10', p10]] as const) {
    const c = await (await ctx()).newPage(), mail = `typ-${k}-${id}@example.test`, clog = watch(c); keep({ [k]: mail }); await c.goto(link); await signUp(c, mail); await b(c, /Accept/).click(); await b(c, 'Looks right').click(); await c.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await c.waitForTimeout(500); if (!(await c.getByLabel('Name', { exact: true }).inputValue())) await c.getByLabel('Name', { exact: true }).fill(k === 'p2' ? 'Reema Paul' : 'Sanjana Das'); await b(c, 'Continue').click(); await b(c, 'Set up my space').click(); await b(c, /profile is ready/).click({ timeout: 20000 }); await b(c, /Skip to Today|Looks good/).first().click(); if (await b(c, 'Continue to Today').count()) await b(c, 'Continue to Today').click(); await home(c);
    if (k === 'p10') sql(`update academy_staff set role='admin' where academy_id='${ac}' and user_id=(select id from auth.users where email='${mail}') returning 1`);
    await tour(c, k); console.log(k, 'ERR', [...new Set(clog)].slice(0, 5).join(' || ')); await c.close();
  }
  keep({ p9: email }); await tour(o, 'p9');
  await home(o); await b(o, 'Menu').click(); await b(o, /Academy/).click(); await o.waitForTimeout(900); console.log('p9 academy:', (await read(o)).words.slice(0, 700)); await o.screenshot({ path: `${DIR}shots/p9-academy.png` });
  const a = await (await ctx()).newPage(), mail = `typ-p11-${id}@example.test`; keep({ p11: mail }); await a.goto(asst); await signUp(a, mail); await a.waitForTimeout(3500); console.log('p11:', JSON.stringify(await read(a)).slice(0, 900)); await a.screenshot({ path: `${DIR}shots/p11-today.png` });
  await b(a, /^Open /).first().click().catch(() => {}); await a.waitForTimeout(900); console.log('p11 open:', (await read(a)).words.slice(0, 500)); await a.screenshot({ path: `${DIR}shots/p11-open.png` });
  console.log('ERR', [...new Set(log)].slice(0, 5).join(' || '));
});
