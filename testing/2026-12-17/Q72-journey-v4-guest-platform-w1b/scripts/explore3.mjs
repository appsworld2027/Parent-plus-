import {require,PREVIEW} from './lib.mjs';
const {chromium}=require('playwright');
const b=await chromium.launch();
for(const dev of ['?devtools=1','']){
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
await p.goto(PREVIEW+'/'+dev);await p.waitForTimeout(2500);
await p.getByText('Explore interface preview').first().click();await p.waitForTimeout(2000);
await p.getByText('☰').click();await p.waitForTimeout(1000);
await p.getByText('Support and safety').first().click();await p.waitForTimeout(2000);
console.log('=== dev',dev);console.log((await p.innerText('body')).slice(0,2200));await p.screenshot({path:`evidence/explore3${dev?'_dev':''}.png`,fullPage:true});
if(dev){await p.getByText('Prepare diagnostic report').click();await p.waitForTimeout(1500);console.log('REPORT>>',(await p.innerText('body')).slice(-700));
 await p.getByText('Run safe error check').click();await p.waitForTimeout(1000);console.log('CHECK>>',(await p.innerText('body')).slice(-900));}
}
await b.close();
