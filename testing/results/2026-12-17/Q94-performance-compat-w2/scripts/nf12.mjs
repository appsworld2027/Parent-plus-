import {open,signin} from './lib.mjs';import fs from 'fs';
const vp=process.argv[2]==='desk'?{w:1024,h:768}:{w:390,h:844};
const {p,b,reqs}=await open(vp);
await signin(p,'qa-q94-small@example.test');await p.waitForTimeout(9000);
const res=[];
async function timed(name,act,marker,wait=30000){
 reqs.length=0;const t=Date.now();await act();
 let tm=null;while(Date.now()-t<wait){const txt=await p.locator('body').innerText().catch(()=>'');if(marker.test(txt)){tm=Date.now()-t;break;}await p.waitForTimeout(150);}
 // quiet
 let last=reqs.length,q=0;while(q<5&&Date.now()-t<wait+5000){await p.waitForTimeout(200);if(reqs.length===last)q++;else{q=0;last=reqs.length;}}
 const txt=(await p.locator('body').innerText()).replace(/\n+/g,' | ');
 const o={name,markerMs:tm,quietMs:Date.now()-t-1000,reqs:reqs.filter(r=>/supabase/.test(r.u)).length,snippet:txt.slice(0,260)};res.push(o);console.log(JSON.stringify(o));
 await p.screenshot({path:`../evidence/NF12-${vp.w}-${name}.png`});
}
const nav=n=>async()=>{await p.getByText(n,{exact:true}).last().click();};
const menu=n=>async()=>{await p.getByText('☰').first().click();await p.waitForTimeout(600);await p.getByText(n,{exact:true}).first().click();};
await timed('students',nav('Students'),/Q94 Child/);
await timed('fees',nav('Fees'),/Fees|₹|fee/i);
await timed('schedule',nav('Schedule'),/Schedule|Batch/i);
await timed('today',nav('Today'),/Good (morning|afternoon|evening)/);
await timed('reports',menu('Reports'),/Reports|Attendance/);
await timed('batches',menu('Batches'),/Q94 Batch/);
await timed('families',menu('Families'),/Famil/);
fs.writeFileSync(`../evidence/NF12-${vp.w}.json`,JSON.stringify(res,null,1));
await b.close();
