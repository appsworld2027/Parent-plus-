import {chromium} from 'playwright'; import {APP} from './lib.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}); const p=await (await b.newContext({viewport:{width:430,height:900},deviceScaleFactor:1})).newPage();
await p.goto(APP,{waitUntil:'networkidle'}); await p.waitForTimeout(2500);
await p.screenshot({path:'shots/probe-home.png'});
console.log(await p.evaluate(()=>document.body.innerText.slice(0,800)));
console.log(await p.evaluate(()=>[...document.querySelectorAll('input,button,[role=button]')].map(e=>(e.tagName+':'+(e.placeholder||e.getAttribute('aria-label')||e.innerText||'')).slice(0,40)).join(' | ')));
await b.close();
