import { launch, BASE, shot, text } from './lib.mjs';
const { browser, page } = await launch();
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText('Sign up as a Coach').click();
await page.waitForTimeout(1500);
console.log(await text(page));
console.log(await page.locator('input').evaluateAll(es => es.map(e => [e.getAttribute('aria-label'), e.placeholder, e.type])));
await shot(page, 'Q20-EXP-signup--before');
await browser.close();
