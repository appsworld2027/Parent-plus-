// W7 lane PERB, part 11: join another academy inside "Name your academy", then unlink it.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PASS, b, dump, signIn, sql } from './real';
const st = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', 'utf8'));
test('inline join and unlink', async ({ browser }) => {
  const o = await (await browser.newContext()).newPage(); await signIn(o, st.owner); await o.getByTestId('v6-today').waitFor(); await b(o, 'Menu').click(); await b(o, /Academy/).click(); await b(o, 'Invite a coach').click(); const l = /https?:\/\/\S+/.exec(await o.getByTestId('v6-invite-link').innerText())![0];
  const c = await (await browser.newContext()).newPage(), mail = `perb-dev${Date.now().toString(36)}@example.test`, db = () => sql(`select s.role,s.revoked_at is null from academy_staff s join auth.users u on u.id=s.user_id where u.email='${mail}'`);
  await c.goto('/'); await b(c, /Get started/).click(); await c.getByLabel('Email', { exact: true }).fill(mail); await c.getByLabel('Password', { exact: true }).fill(PASS); await c.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(c, 'Create account').click(); await c.getByTestId('v6-profile').waitFor(); await c.getByLabel('Name', { exact: true }).fill('Dev Pillai'); await c.getByRole('checkbox', { name: 'Football', exact: true }).click(); await b(c, 'Continue').click(); await c.getByTestId('v6-academy').waitFor();
  await c.getByLabel(/name, code,? or link/i).first().fill(l); await b(c, 'Join academy').click(); await dump(c, 'perb-i-joined', 2000); console.log(db());
  await b(c, 'Unlink').click(); await dump(c, 'perb-i-unlinked', 1500); console.log(db());
});
