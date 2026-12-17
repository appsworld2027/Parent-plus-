import {open,signin} from './lib.mjs';import fs from 'fs';
const {p,b,reqs,ctx}=await open();
await signin(p,'qa-q94-big@example.test');await p.waitForTimeout(9000);
await p.getByText('☰').first().click();await p.waitForTimeout(500);await p.getByText('Settings and account',{exact:true}).first().click();await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Settings',exact:true}).click();await p.waitForTimeout(3000);
const txt=await p.locator('body').innerText();console.log(txt.replace(/\n+/g,' | ').slice(0,1500));
const btn=p.getByRole('button',{name:'Export my data'});console.log('export btn',await btn.count());
if(await btn.count()){reqs.length=0;const t=Date.now();const dl=p.waitForEvent('download',{timeout:120000}).catch(()=>null);await btn.click();
 let msg=null;while(Date.now()-t<120000){const x=await p.locator('body').innerText();const m=x.match(/Saved [^\n]+|could not be built[^\n]*|Download works[^\n]*/);if(m){msg=m[0];break;}await p.waitForTimeout(300);}
 const d=await dl;console.log('export ms',Date.now()-t,msg,'reqs',reqs.filter(r=>/supabase/.test(r.u)).length);
 if(d){const f='/tmp/claude-0/s/934626150196/scratchpad/exp.json';await d.saveAs(f);const j=JSON.parse(fs.readFileSync(f,'utf8'));const tabs=j.tables||j;console.log(Object.keys(j).slice(0,10),Object.entries(tabs).map(([k,v])=>k+':'+(Array.isArray(v)?v.length:typeof v)).join(' '));}
}
await p.screenshot({path:'../evidence/NF12-export.png'});
await b.close();
