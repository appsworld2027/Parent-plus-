import fs from 'node:fs'; import * as L from './lib.mjs';
const log=(...a)=>console.log(...a);
const url=fs.readFileSync(L.CR+'pageurl.txt','utf8').trim().replace(/^https:\/\/[^/]+/,L.BASE);
const {browser,ctx,page}=await L.open(); page.setDefaultTimeout(30000);
const r=await page.goto(L.BASE+'/',{waitUntil:'networkidle'}); log('status',r.status(),'title',await page.title(),'| signin visible:',await page.getByRole('button',{name:'Sign in',exact:true}).count());
await L.shot(page,'RUN','00-signin');
await page.goto(url,{waitUntil:'domcontentloaded'}); await page.waitForTimeout(6000);
log((await L.text(page,2500)).replace(/\n+/g,' | ')); log((await page.locator('button,[role=button],[role=radio],input,textarea,select').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,50)))).join(' | '));
await L.shot(page,'RUN','01-visitor-page'); await browser.close();
