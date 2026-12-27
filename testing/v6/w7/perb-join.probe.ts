// W7 lane PERB, part 2: the owner makes every kind of invite, and the invited coach joins from the private link while the owner is signed in.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { PASS, b, dump, signIn, sql, watch } from './real';
const DIR = '/tmp/claude-0/s/088294314898/scratchpad/perb/';
const load = () => JSON.parse(readFileSync(DIR + 'state.json', 'utf8')), save = (x: object) => writeFileSync(DIR + 'state.json', JSON.stringify({ ...load(), ...x }, null, 1));
export async function signUpForm(p: Page, email: string) { const m = p.getByLabel('Confirm password', { exact: true }); if (!await m.count()) await b(p, /^(Sign up|Create account|Create an account|New here.*)$/).first().click();
  await p.getByLabel('Email', { exact: true }).fill(email); await p.getByLabel('Password', { exact: true }).fill(PASS); await m.fill(PASS); await b(p, 'Create account').click(); }
test('invites and joining', async ({ browser }) => {
  const st = load(), own = await (await browser.newContext()).newPage(), olog = watch(own);
  sql(`insert into enrolments(academy_id,student_id,batch_id) select a.id,s.id,b.id from academies a join auth.users u on u.id=a.owner_id join students s on s.academy_id=a.id join batches b on b.academy_id=a.id and b.name='Beginners' where u.email='${st.owner}' and s.name<>'Kabir' on conflict do nothing`);
  await signIn(own, st.owner); await own.getByTestId('v6-today').waitFor();
  await b(own, 'Menu').click(); await b(own, /Academy/).click(); await b(own, /Meera Rao/).click(); await b(own, 'Create invite link').first().waitFor();
  const make = async (name: string, cls?: string, email?: string) => { await own.getByLabel('Coach name').fill(name); if (email) await own.getByLabel('Coach email').fill(email); if (cls) await own.getByRole('checkbox', { name: `Class ${cls}` }).click();
    await b(own, 'Create invite link').first().click(); const f = own.getByLabel('Invite link', { exact: true }).first(); await f.waitFor(); const v = await f.inputValue(); await b(own, 'Hide link').first().click(); return v; };
  const neha = await make('Neha Iyer', 'Beginners'), named = await make('Rahul Das', 'Beginners', `perb-rahul${st.id}@example.test`), revoked = await make('Tara Revoked'), expired = await make('Uma Expired');
  await b(own, /^Cancel invite/).nth(1).scrollIntoViewIfNeeded(); 
  await own.screenshot({ path: '/tmp/claude-0/s/088294314898/scratchpad/shots/perb-invites.png' });
  const list = await own.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ')); console.log('LIST', /Confirm changes.*?Assistants/.exec(list)?.[0].slice(-900));
  // cancel Tara's
  const names = await own.getByText(/· Pending invite$/).allInnerTexts(), at = names.findIndex(n => n.startsWith('Tara')); await b(own, /^Cancel invite/).nth(at).click(); await b(own, /^Yes, cancel invite/).click(); await own.getByText('Invite cancelled.').waitFor();
  const { createHash } = await import('node:crypto'), hash = (l: string) => createHash('sha256').update(l.split('=')[1]).digest('hex');
  sql(`update academy_invites set expires_at=now()-interval '1 hour', created_at=now()-interval '15 days' where token_hash='${hash(expired)}'`);
  // assistant
  await own.getByRole('checkbox', { name: 'Batch Beginners' }).click(); await b(own, 'Create invite link').last().click(); await own.waitForTimeout(1200);
  const asst = (await own.locator('input').evaluateAll(xs => xs.map(x => (x as HTMLInputElement).value))).find(v => v.includes('assistant_invite'));
  save({ neha, named, revoked, expired, asst }); console.log('ASST', !!asst, 'OE:', olog.join(' || '));
  // the invited coach
  const cx = await browser.newContext(), c = await cx.newPage(), log = watch(c), email = `perb-neha${st.id}@example.test`; let n = 0; const d = (x: string, w = 900) => dump(c, `perb-inv${++n}-${x}`, w);
  await c.goto(neha); await d('open'); console.log('URL', c.url());
  await signUpForm(c, email); await c.getByTestId('v6-invite').waitFor(); await d('invite');
  await b(c, 'Accept and verify my number').click(); await c.getByTestId('v6-role').waitFor(); await d('role');
  await b(c, 'Ask the owner to change it').click(); await d('asked', 400);
  await c.close(); const c2 = await cx.newPage(); const log2 = watch(c2); const d2 = (x: string, w = 900) => dump(c2, `perb-inv${++n}-${x}`, w);
  await c2.goto('/'); await d2('resumed', 1500); await b(c2, 'Looks right').click(); await d2('profile');
  await c2.getByRole('checkbox', { name: /Phonetics/ }).click(); await c2.getByRole('radio', { name: 'Female' }).click(); await b(c2, 'Continue').click(); await c2.getByTestId('v6-assigned').waitFor(); await d2('classes');
  await b(c2, 'Set up my space').click(); await d2('build', 1500); await b(c2, /profile is ready/).click({ timeout: 15000 }).catch(() => {}); await d2('after');
  if (await b(c2, /Looks good/).count()) { await b(c2, /Looks good/).click(); await d2('personalise'); }
  if (await b(c2, 'Continue to Today').count()) await b(c2, 'Continue to Today').click(); await c2.getByTestId('v6-today').waitFor(); await d2('today', 1500);
  save({ nehaMail: email }); console.log('E1', log.join(' || ')); console.log('E2', log2.join(' || '));
});
