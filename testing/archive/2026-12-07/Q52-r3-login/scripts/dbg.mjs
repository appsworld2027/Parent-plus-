import * as L from './lib.mjs';
const {browser,page}=await L.open({state:L.CRED+'coach.json'});
await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
console.log((await L.text(page,600)).replace(/\n+/g,' | ')); await browser.close();
