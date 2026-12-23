// Lane TYP: the assistant on a real link, and the page snapshot looked at a second time (its code pattern and the week titles).
import { test } from '@playwright/test';
import jsQR from 'jsqr';
// @ts-ignore -- pngjs ships no types; used only to read a picture in this test
import { PNG } from 'pngjs';
import { PASS, b, onboard, signIn } from './real';
import { DIR, keep, kept, read } from './typ-kit';
const id = Date.now().toString(36), page = async (x: import('@playwright/test').Browser, scale = 1) => (await x.newContext({ viewport: { width: 390, height: 812 }, deviceScaleFactor: scale })).newPage();
test('assistant', async ({ browser }) => {
  const o = await page(browser), mail = `typ-p11-${id}@example.test`; await signIn(o, kept().p9); await o.getByTestId('v6-today').waitFor({ timeout: 15000 }); await b(o, 'Menu').click(); await b(o, /Academy/).click(); await b(o, /Usha Bhat/).click(); await b(o, 'Create invite link').first().waitFor();
  await o.getByRole('checkbox', { name: 'Batch Beginners' }).last().click(); await b(o, 'Create invite link').last().click(); await o.waitForTimeout(1500); const link = (await o.locator('input').evaluateAll(xs => xs.map(x => (x as HTMLInputElement).value))).find(v => v.includes('assistant_invite'));
  const a = await page(browser); await a.goto(link!); await b(a, /Get started|Create account/).first().waitFor({ timeout: 12000 }); await a.waitForTimeout(800); await b(a, /Get started|Create account/).first().click(); await a.getByLabel('Email', { exact: true }).fill(mail); await a.getByLabel('Password', { exact: true }).fill(PASS); await a.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(a, 'Create account').click(); await a.waitForTimeout(4000); keep({ p11: mail });
  console.log('p11', JSON.stringify(await read(a)).slice(0, 900)); await a.screenshot({ path: `${DIR}shots/p11-today.png` }); await a.getByRole('button', { name: /^Open / }).last().click(); await a.waitForTimeout(1200); console.log('p11 open', (await read(a)).words.slice(0, 500)); await a.screenshot({ path: `${DIR}shots/p11-open.png` });
});
test('snapshot again', async ({ browser }) => {
  const a = await page(browser, 3); await onboard(a, { email: `typ-snap-${id}@example.test`, name: 'Gauri Mathur', gender: 'Female', week: 'Sat 8.15am Kavita' }, async n => { if (n !== 'snapshot') return;
    await b(a, 'Programme').or(a.getByRole('tab', { name: 'Programme' })).first().click(); await a.waitForTimeout(500); await a.screenshot({ path: `${DIR}shots/snap-programme.png`, scale: 'css' }); console.log('week title colour', await a.getByText('Week 1', { exact: true }).evaluate(e => getComputedStyle(e).color));
    const c = PNG.sync.read(await a.getByLabel('QR code', { exact: true }).first().screenshot({ path: `${DIR}shots/snap-code.png` })); console.log('code reads', jsQR(new Uint8ClampedArray(c.data), c.width, c.height)?.data ?? 'nothing', c.width); });
});
