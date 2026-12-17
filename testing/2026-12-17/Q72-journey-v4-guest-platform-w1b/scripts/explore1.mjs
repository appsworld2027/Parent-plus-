import {require,PREVIEW} from './lib.mjs';
const {chromium}=require('playwright');
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
await p.goto(PREVIEW+'/?devtools=1');await p.waitForTimeout(3000);
const btns=async()=>console.log('BUTTONS',JSON.stringify(await p.$$eval('[role=button],button,a',e=>e.map(x=>(x.getAttribute('aria-label')||x.innerText||'').trim().slice(0,40)))));
await btns();
await p.getByText('Explore interface preview').first().click();await p.waitForTimeout(2500);
console.log((await p.innerText('body')).slice(0,800));await p.screenshot({path:'evidence/explore1.png'});await btns();
await b.close();
