// Lane RTB: the invited coach comes by the private link, signed out; every step to Today; then the class runs.
import { test } from '@playwright/test';
import { b, classNow, dump, signIn, sql } from './real';
import { S, academyOf, keep, makeAccount, phone, st, steps, tab } from './rtb';
test('invited coach joins', async ({ browser }) => {
  test.setTimeout(200_000); const v = st(), p = await phone(browser), s = steps(p, 'neha', 700), mail = `rtb-neha${v.id}@example.test`, ac = academyOf(v.owner);
  sql(`insert into enrolments(academy_id,student_id,batch_id) select '${ac}',s.id,b.id from students s join batches b on b.academy_id=s.academy_id and b.name=case when s.name='Kabir' then 'Advanced' else 'Beginners' end where s.academy_id='${ac}' on conflict do nothing`);
  await s('open', () => p.goto(v.neha), 2500); console.log('URL', p.url());
  await s('open-tap', () => b(p, /Open my invitation|Get started/).first().click()); 
  await makeAccount(p, mail); await p.waitForTimeout(350); await p.screenshot({ path: `${S}neha-just.png` }); await p.getByTestId('v6-invite').waitFor(); await s('invite', undefined, 200);
  await s('role', () => b(p, 'Accept and verify my number').click(), 1300); await s('asked', () => b(p, 'Ask the owner to change it').click(), 500);
  await s('profile', () => b(p, 'Looks right').click(), 1300); console.log('NAME', JSON.stringify(await p.getByLabel('Name', { exact: true }).inputValue()));
  await p.getByRole('checkbox', { name: /Phonetics/ }).click(); await p.getByRole('radio', { name: 'Female' }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-assigned').waitFor(); await s('classes');
  await s('build', () => b(p, 'Set up my space').click(), 2500); await s('after', () => b(p, /profile is ready/).click({ timeout: 15000 }), 1200);
  if (await b(p, /Looks good/).count()) await s('looks', () => b(p, /Looks good/).click()); await s('today', () => b(p, 'Continue to Today').click(), 2500); keep({ nehaMail: mail });
  console.log('live', classNow(v.owner, 10)); await s('live', () => p.reload(), 3000); if (await b(p, 'Sign in').count()) { await signIn(p, mail); await s('live', undefined, 3000); }
  await s('classtab', () => tab(p, 'Classes')); await s('menu', () => b(p, 'Menu').first().click()); void dump;
});
