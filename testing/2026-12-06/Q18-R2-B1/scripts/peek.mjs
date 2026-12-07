import { launch, BASE, shot, text } from './lib.mjs';
const { browser, page } = await launch(undefined, process.argv[2] || 'coach');
await page.goto(BASE + (process.argv[3] || ''), { waitUntil: 'networkidle' }); await page.waitForTimeout(6000);
console.log(await text(page)); await shot(page, 'Q40-peek'); await browser.close();
