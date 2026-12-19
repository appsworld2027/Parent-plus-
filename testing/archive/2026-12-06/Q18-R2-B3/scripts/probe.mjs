import {open,texts,BASE,STATE} from './lib.mjs';
const {browser,page,log}=await open({state:`${STATE}/owner.json`});
await page.goto(BASE); await page.waitForTimeout(12000); console.log(await texts(page,800)); console.log(JSON.stringify(log)); await browser.close();
