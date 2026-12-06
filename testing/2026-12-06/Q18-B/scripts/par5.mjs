import { BASE, launch, shot, text, log, save, btn, PW, stepper } from './lib.mjs';
const { browser, page } = await launch();
const R = {}; const step = stepper(page, R);
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText('Sign up as a Parent').click(); await page.waitForTimeout(800);
await page.getByText('Back to sign in').click(); await page.waitForTimeout(800);
await page.getByLabel('Email address').fill('qa-q20-r1-parent@example.test');
await page.getByLabel('Password', { exact: true }).fill(PW);
await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(9000);
const t = await text(page); console.log(t.slice(0, 2500));
await shot(page, 'coach-w3-money-SC-001--parent-home');
await page.screenshot({ path: '../screenshots/coach-w3-money-SC-001--parent-home-full.png', fullPage: true });
console.log(await page.getByRole('button').allInnerTexts());
const paid = page.getByRole('button', { name: /I have paid/ });
if (await paid.count()) {
  await step('i paid x2', async () => { await paid.first().dblclick(); await page.waitForTimeout(5000); }, 'coach-w3-money-SC-002--parent-i-paid');
  console.log((R['i paid x2'].text || '').slice(0, 2500));
}
save('par5.json', { R, log });
await browser.close();
