import {browser,APP} from './lib.mjs';
const {b,p}=await browser(430,900); await p.goto(APP+'/c/qa-p198-clay',{waitUntil:'networkidle'}); await p.waitForTimeout(2500);
console.log((await p.evaluate(()=>document.body.innerText)).replace(/\n/g,' / ').slice(0,400)); await p.screenshot({path:'shots/ADV28-slug-page-flag-off.png'}); await b.close();
