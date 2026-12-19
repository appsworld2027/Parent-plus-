import { launch, shot, text, log, signin } from './lib.mjs';
const { browser, page } = await launch();
await signin(page, 'qa-q20-r1-coach@example.test');
console.log(await page.locator('input,textarea').evaluateAll(es => es.map(e => [e.getAttribute('aria-label'), e.placeholder, e.id])));
await page.getByRole('button', { name: 'Create my class' }).click();
await page.waitForTimeout(1500);
console.log((await text(page)).match(/Start with one class.{0,400}/)?.[0]);
await browser.close();
