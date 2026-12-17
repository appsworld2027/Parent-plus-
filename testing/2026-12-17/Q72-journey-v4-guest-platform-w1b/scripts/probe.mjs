import {createRequire} from 'module';const require=createRequire('/home/user/Parent-plus-/package.json');
const {chromium}=require('playwright');
const P='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
const t=Date.now();const r=await p.goto(P+'/',{waitUntil:'load',timeout:60000});console.log(r.status(),Date.now()-t);
await p.waitForTimeout(4000);console.log(p.url());console.log((await p.innerText('body')).slice(0,600));
await p.screenshot({path:'evidence/probe.png'});await b.close();
