import {open,BASE,shot,texts} from './lib.mjs';
const {browser,page,log}=await open();
await page.goto(BASE); await page.waitForTimeout(6000);
console.log(await texts(page));
await shot(page,'Q25-explore','00-landing');
console.log(JSON.stringify(log));
await browser.close();
