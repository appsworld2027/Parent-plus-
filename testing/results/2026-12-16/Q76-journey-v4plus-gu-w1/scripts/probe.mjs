import {rpc,PREVIEW} from './lib.mjs';
import {chromium} from 'playwright';
const r=await rpc('public_coach_page_v2',{p_ref:'qa76-art-studio'}); console.log('rpc slug',r.status,JSON.stringify(r.json).slice(0,500));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}); const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1}); const p=await ctx.newPage();
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(PREVIEW+'/c/qa76-art-studio',{waitUntil:'networkidle'}); await p.waitForTimeout(2500);
console.log('title',await p.title()); console.log('robots',await p.evaluate(()=>[...document.querySelectorAll('meta[name=robots]')].map(m=>m.content)));
console.log((await p.innerText('body')).slice(0,1500)); await p.screenshot({path:'evidence/probe.png',fullPage:true}); console.log(errs.slice(0,5));
await b.close();
