import { BASE, launch, shot, text, log, save, btn, PW } from './lib.mjs';
const { browser, page } = await launch();
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText('Sign up as a Parent').click(); await page.waitForTimeout(800);
await page.getByText('Back to sign in').click(); await page.waitForTimeout(800);
await page.getByLabel('Email address').fill('qa-q20-r1-parent@example.test');
await page.getByLabel('Password', { exact: true }).fill(PW);
await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(8000);
const t = await text(page); console.log(t.slice(0, 400));
if (/Your parent name/.test(t)) {
  await page.getByLabel('Your parent name').fill('Ria Parent Test');
  await page.getByLabel('Family name').fill('QA-q20r1-Family');
  await btn(page, 'Create my family workspace').click(); await page.waitForTimeout(8000);
}
console.log(await text(page));
await shot(page, 'coach-w1-families-SC-002--parent-home');
await page.screenshot({ path: '../screenshots/coach-w1-families-SC-002--parent-home-full.png', fullPage: true });
console.log(await page.getByRole('button').allInnerTexts());
console.log(await page.locator('input,textarea').evaluateAll(es => es.map(e => [e.getAttribute('aria-label'), e.placeholder])));
await browser.close();
