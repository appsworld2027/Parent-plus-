import {chromium} from './mock.mjs';import {PREVIEW} from './lib.mjs';
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
const t0=Date.now();const r=await p.goto(PREVIEW+'/c/qa72-nonexistent',{timeout:90000});console.log('status',r.status(),Date.now()-t0,'ms');
let last='';for(let i=0;i<14;i++){await p.waitForTimeout(5000);const t=(await p.innerText('body')).replace(/\n/g,' | ').slice(0,120);if(t!==last){console.log(Math.round((Date.now()-t0)/1000)+'s',t);last=t;}}
console.log('title',await p.title(),await p.$$eval('meta[name=robots]',e=>e.map(x=>x.content)));
await p.screenshot({path:'evidence/Q72-real-nonexistent.png'});await b.close();
