import { BASE, launch, shot, text, log, save, btn, PW } from './lib.mjs';
const { browser, page } = await launch();
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText('Sign up as a Parent').click(); await page.waitForTimeout(800);
await page.getByText('Back to sign in').click(); await page.waitForTimeout(800);
await page.getByLabel('Email address').fill('qa-q20-r1-parent@example.test');
await page.getByLabel('Password', { exact: true }).fill(PW);
await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(9000);
for (const tab of ['Explore', 'Week']) {
  await page.getByText(tab, { exact: true }).last().click(); await page.waitForTimeout(4000);
  const t = await text(page); console.log('### ' + tab + ' ' + (t.match(/(fee|Fee|UPI|paid|Pay)[^|]*/g) || []).join(' / ') + ' :: ' + t.slice(0, 300));
  await shot(page, 'coach-w3-money-SC-001--parent-' + tab.toLowerCase());
}
await browser.close();
