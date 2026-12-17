import {require,PREVIEW} from './lib.mjs';
const {chromium}=require('playwright');
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
await p.goto(PREVIEW+'/?devtools=1');await p.waitForTimeout(2500);
await p.getByText('Explore interface preview').first().click();await p.waitForTimeout(2000);
await p.getByLabel('Menu').first().click().catch(async()=>{await p.getByText('☰').click()});await p.waitForTimeout(1500);
console.log((await p.innerText('body')).slice(0,1500));await p.screenshot({path:'evidence/explore2.png'});
await b.close();
