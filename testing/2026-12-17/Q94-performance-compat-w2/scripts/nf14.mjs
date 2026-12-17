import {open,BASE,vitals} from './lib.mjs';import fs from 'fs';
for(const mode of (process.argv[2]||'normal,slow').split(',')){
const {p,b,reqs}=await open({throttle:mode==='slow'});await p.addInitScript(vitals);
const t=Date.now();await p.goto(BASE+'/c/qa94-art-studio',{waitUntil:'commit'});
let tm=null,txt='';while(Date.now()-t<60000){txt=await p.locator('body').innerText().catch(()=>'');if(/Sketching basics|Five years/.test(txt)){tm=Date.now()-t;break;}await p.waitForTimeout(150);}
await p.waitForTimeout(1500);const m=await p.evaluate(()=>({lcp:window.__lcp,cls:window.__cls}));
const imgs=await p.evaluate(()=>[...document.images].map(i=>({s:i.src.slice(-40),lazy:i.loading})));
const scripts=reqs.filter(r=>/\.js/.test(r.u)).length;
const o={mode,usableMs:tm,...m,imgs:imgs.length,reqs:reqs.length,scripts,body:txt.replace(/\n+/g,' | ').slice(0,500)};console.log(JSON.stringify(o));
await p.screenshot({path:`../evidence/NF14-page-${mode}.png`});await b.close();}
