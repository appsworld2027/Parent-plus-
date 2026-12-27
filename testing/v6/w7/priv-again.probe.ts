// W7 lane PRIV: second reproduction of the two name leaks, with the exact request, the answer and what the other family's account reads.
import { test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, dump, PASS, SHOTS, signIn } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'priv-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
test('again', async ({ browser }) => {
  test.setTimeout(100_000); const net: string[] = [], c = await (await browser.newContext(o)).newPage(), p = await (await browser.newContext(o)).newPage();
  for (const [who, x] of [['COACH', c], ['PARENT of Mira', p]] as const) x.on('response', async r => { if (/rpc\/(send_batch_announcement|get_parent_announcements)/.test(r.url())) { const body = await r.text().catch(() => ''); net.push(`${who}: POST ${new URL(r.url()).pathname}\n  request ${r.request().postData()}\n  answer ${r.status()} ${body}`); } });
  await signIn(c, S.coach); await c.getByTestId('v6-today').waitFor(); await b(c, /Classes$/).last().click(); await c.waitForTimeout(800); await c.getByRole('button', { name: /, Beginners,/ }).first().click(); await b(c, /Send broadcast message/).click(); await c.getByLabel('Your message').fill('Om led the class walk'); await b(c, 'Approve and send').click(); await c.waitForTimeout(1500);
  await c.getByRole('button', { name: /Mira and Kabir/ }).first().click(); await dump(c, 'priv-n1', 500); await b(c, /Put the class back on/).click(); await c.waitForTimeout(500); console.log((await c.locator('body').innerText()).slice(-400)); await b(c, /tell parents/i).last().click(); await c.waitForTimeout(1500);
  await p.goto('/parent'); await p.getByLabel('Email address').first().fill(S.parent); await p.locator('input[type=password]').first().fill(PASS); await b(p, 'Sign in').click(); await b(p, 'Refresh family records').waitFor(); await p.waitForTimeout(2500);
  const t = await p.locator('body').innerText(); const text = net.join('\n') + `\nparent’s screen: "Om led the class walk" ${t.includes('Om led the class walk')}; class message: ${t.match(/Class update:.*/g)?.join(' || ')}`; console.log(text.slice(0, 3000)); writeFileSync(SHOTS + '../priv-again.txt', text);
});
