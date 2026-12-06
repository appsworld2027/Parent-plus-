import { open, signin, body, snap } from './lib.mjs';
const { browser, page, diag } = await open(); await signin(page, '/parent', process.argv[2] || 'parentA'); await page.waitForTimeout(12000);
console.log((await body(page)).slice(0, 1500)); console.log(diag); await snap(page, 'Q43-DIAG', 'signin-' + (process.argv[2] || 'parentA')); await browser.close();
