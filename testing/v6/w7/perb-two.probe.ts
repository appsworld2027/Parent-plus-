// W7 lane PERB, part 5: a coach with an academy of their own meets every kind of link, asks another academy by name, and joins one.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { PASS, b, dump, signIn, sql, watch } from './real';
const F = '/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', st = JSON.parse(readFileSync(F, 'utf8'));
test('own academy and another', async ({ browser }) => {
  const c = await (await browser.newContext()).newPage(), o = await (await browser.newContext()).newPage(), log = watch(c), email = `perb-arjun${st.id}@example.test`, id = Date.now().toString(36); let n = 0;
  const step = async (p: Page, x: string, f: () => Promise<unknown>, w = 1300) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 220)); } await dump(p, `perb-w${String(++n).padStart(2, '0')}-${x}`, w); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 500)); };
  const mail = email.replace('@', id + '@'); await c.goto('/'); await b(c, /Get started/).click(); await c.getByLabel('Email', { exact: true }).fill(mail); await c.getByLabel('Password', { exact: true }).fill(PASS); await c.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(c, 'Create account').click();
  await c.getByTestId('v6-profile').waitFor(); await c.getByLabel('Name', { exact: true }).fill('Arjun Nair'); await c.getByRole('checkbox', { name: 'Gymnastics', exact: true }).click(); await c.getByRole('radio', { name: 'Male', exact: true }).click(); await b(c, 'Continue').click(); await c.getByTestId('v6-academy').waitFor();
  writeFileSync(F, JSON.stringify({ ...st, arjun: mail }, null, 1));
  const box = c.getByLabel(/name, code,? or link/i).first();
  const tail = async (x: string) => { await c.waitForTimeout(1400); console.log(x, '=>', (await c.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').split('Paste').pop()!.split('Optional.').pop()!.slice(0, 420)); await c.screenshot({ path: `/tmp/claude-0/s/088294314898/scratchpad/shots/perb-l-${x}.png` }); };
  for (const [k, v] of [['used', st.neha], ['revoked', st.revoked], ['expired', st.expired], ['others', st.named], ['wrong', 'http://127.0.0.1:18092/?coach_invite=' + 'a'.repeat(64)], ['foreign', 'https://evil.example/?coach_invite=' + 'a'.repeat(64)], ['short', 'Me'], ['hidden', 'Meera']] as const) { await box.fill(v); await tail(k); }
  sql(`update academies set discoverable=true, area='Indiranagar' where owner_id=(select id from auth.users where email='${st.owner}')`);
  await box.fill('Mee '); await tail('found'); await b(c, 'Link').click(); await tail('asked');
  await box.fill('Join us on Coach Plus! ' + st.link + ' see you'); await tail('card'); await b(c, 'Not this one?').click(); await tail('not-this');
  await box.fill(st.link.split('=')[1]); await tail('code');
  await step(c, 'continue', () => b(c, 'Continue').click()); await step(c, 'later', () => b(c, 'I’ll add this later').click(), 2000);
  // the owner answers
  await signIn(o, st.owner); await o.getByTestId('v6-today').waitFor(); await step(o, 'own-notif', () => b(o, 'Notifications').click()); await b(o, 'Back').click();
  await step(o, 'own-academy', async () => { await b(o, 'Menu').click(); await b(o, /Academy/).click(); }); await step(o, 'own-approved', () => b(o, /Approve|Accept/).first().click());
  await step(c, 'reload', () => c.reload(), 2500);
});
