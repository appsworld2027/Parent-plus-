// Lane SWA, QA-DEF-13781: the list of children cannot be read. Expected, written first: nothing can be copied, the coach reads why, and Try again repairs it with the typed words still there. Local only.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn } from './real';
const D = '/tmp/w7/swa/', m = JSON.parse(readFileSync(D + 'main.json', 'utf8'));
test('list', async ({ browser }) => {
  test.setTimeout(200_000); const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); p.setDefaultTimeout(8000); const hit: string[] = [];
  await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); let broken = true; const mode = process.env.MODE ?? 'abort';
  await p.route(/rest\/v1\//, async r => { const u = r.request().url().replace(/.*rest\/v1\//, '').slice(0, 60); if (broken && (process.env.PART ? /^(students|enrolments)\b/ : /^(?!.*(visitor|seen|provider|academies|coach_pages|profiles))/).test(u)) { hit.push(u.split('?')[0]); return mode === 'abort' ? r.abort() : r.fulfill({ status: 500, body: '{}' }); } return r.continue(); });
  await b(p, 'Menu').click(); await p.waitForTimeout(700); await p.getByRole('button', { name: /Enquiries/ }).first().click(); await p.getByLabel('Reply to Priya').first().click();
  const s = p.getByTestId('v6-sheet'); await s.locator('textarea').last().fill('Hello Priya, see you on Saturday.');
  for (const t of [1, 5, 10, 20]) { await p.waitForTimeout(t === 1 ? 1000 : t * 500); console.log('>>', t, (await s.innerText()).replace(/\s*\n\s*/g, ' | ').slice(-330)); }
  await p.screenshot({ path: `${D}shots/list-${mode}.png` }); console.log('>> stopped', [...new Set(hit)].join(' ')); broken = false; const again = s.getByRole('button', { name: /^Try again/ });
  if (await again.count()) { await again.click(); await p.waitForTimeout(3000); console.log('>> again', (await s.innerText()).replace(/\s*\n\s*/g, ' | ').slice(-300), await s.locator('textarea').last().inputValue()); await s.getByRole('button', { name: /^Approve/ }).click(); await p.waitForTimeout(800); console.log('>> copied', await p.evaluate(() => navigator.clipboard.readText())); }
});
