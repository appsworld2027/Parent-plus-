// Lane RTH, QA-DEF-13359 second part: a wording release handed to this browser only (nothing is published). Every line of three lanes starts with "ZZ"; what V6 then says without it stands in code.
import { readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, signIn } from './real';
import { now, step } from './rtd-kit';
import { tab, words } from './rta-kit';
import { phone, say, shot, st } from './rth-kit';
const L = '/tmp/claude-0/s/088294314898/scratchpad/w10/app/src/library/data/copy/lanes/', copy: Record<string, string> = {};
for (const f of ['more-a', 'classes', 'shell']) for (const [k, v] of Object.entries(JSON.parse(readFileSync(`${L}${f}.en.json`, 'utf8')) as Record<string, string>)) if (typeof v === 'string' && v.length < 390) copy[`app|${k}`] = 'ZZ ' + v;
test('changed words are what V6 says', async ({ browser }) => {
  test.setTimeout(200_000); const p = await phone(browser), ask: string[] = []; await p.route(/library_release/, async r => { ask.push(r.request().url().split('?')[1]!.slice(0, 60)); const one = /select=version%2Ccopy|select=version,copy/.test(r.request().url()), row = one ? { version: 9999, copy } : { version: 9999 }; const obj = /pgrst\.object/.test(r.request().headers().accept ?? ''); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(obj ? row : [row]) }); });
  await signIn(p, st.owner); await p.waitForTimeout(3500); await p.reload(); await p.waitForTimeout(3500); say('release asked', ask.length, await now(p, 160));
  const menu = async (x: RegExp) => { await p.goto('/'); await p.waitForTimeout(1800); await b(p, /Menu$/).first().click(); await p.waitForTimeout(400); await b(p, x).first().click(); await p.waitForTimeout(1000); };
  const alerts = async () => (await p.locator('[role=alert],[role=status],[data-testid=v6-toast]').allInnerTexts()).join(' / ');
  await step('support empty', async () => { await menu(/Settings/); await b(p, /Support: /).first().click(); await p.waitForTimeout(700); await b(p, /Open a case/).first().click(); await p.waitForTimeout(500); say('support', await alerts(), (await words(p, 900))); await shot(p, 'words-support'); await p.getByRole('textbox').first().fill('Fictional gate left open'); await b(p, /Open a case/).first().click(); await p.waitForTimeout(1500); say('case', await alerts()); await shot(p, 'words-case'); });
  await step('staff empty', async () => { await menu(/Academy/); await b(p, /Meera/).first().click(); await p.waitForTimeout(900); for (const x of await b(p, /Create invite link/).all()) { await x.click(); await p.waitForTimeout(700); say('staff', await alerts()); } await shot(p, 'words-staff'); });
  await step('connect refused', async () => { await p.goto('/'); await p.waitForTimeout(1800); await tab(p, 'Students'); await p.waitForTimeout(700); await b(p, /^Uma/).first().click(); await p.waitForTimeout(700); await b(p, /Connect Uma/).first().click(); await p.waitForTimeout(500); await p.route(/issue_parent_link_invite/, r => r.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"x"}' })); await p.getByRole('textbox').first().fill('rth-nobody@example.test'); await p.getByRole('checkbox').first().click(); await b(p, /Make the invitation/).first().click(); await p.waitForTimeout(1200); say('connect', await alerts(), (await words(p, 3000)).slice(-500)); await shot(p, 'words-connect'); });
  await step('card', async () => { await p.goto('/'); });
});
