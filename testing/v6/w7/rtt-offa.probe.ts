// Lane RTT: V6 off (18093): where a coach can send, first look.
import { test } from '@playwright/test';
import { b, signIn } from './real';
import { phone, say, seed, steps } from './rtt-kit';
const v = seed('off');
test('look', async ({ browser }) => { test.setTimeout(120_000); const p = await phone(browser), s = steps(p, 'of', 1100); await p.goto('/'); say((await p.locator('body').innerText()).slice(0, 400)); await s('in', async () => { await signIn(p, v.owner).catch(async () => { await p.getByLabel(/Email/).first().fill(v.owner); await p.locator('input[type=password]').first().fill('fictional-pass-9'); await b(p, 'Sign in').last().click(); }); }, 4000);
  const all = async () => say('B', await p.locator('button:visible,[role=button]:visible,[role=tab]:visible,textarea:visible,input:visible').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent).join(' · '))); await all();
  for (const n of [/^(📅\s*)?(Schedule|Classes)$/, /Students|Kids/, /Feedback|Share/, /More|Studio|Profile/]) { await s('tab' + String(n).slice(2, 9).replace(/\W/g, ''), () => p.getByRole('tab', { name: n }).or(b(p, n)).last().click(), 1800); await all(); } });
