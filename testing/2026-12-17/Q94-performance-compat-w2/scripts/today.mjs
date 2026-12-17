import {open,signin,BASE,vitals} from './lib.mjs';
import fs from 'fs';
const mode=process.argv[2]||'normal';const email=process.argv[3]||'qa-q94-big@example.test';const tag=process.argv[4]||'big';
const {p,b,reqs}=await open({throttle:mode==='slow'});
await p.addInitScript(vitals);
const isLoading=async()=>/Finding your next class|Loading today|Loading your week|Checking…|Loading messages|Preparing your month|Choosing today/.test(await p.locator('body').innerText());
await p.goto(BASE+'/');await p.waitForTimeout(3000);
await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill((await import('./q.mjs')).PW);
reqs.length=0;const t0=Date.now();
await p.getByRole('button',{name:'Sign in',exact:true}).click();
let tHeader=null,tDone=null;
while(Date.now()-t0<60000){const txt=await p.locator('body').innerText().catch(()=>'');if(!tHeader&&/Good (morning|afternoon|evening)/.test(txt))tHeader=Date.now()-t0;if(tHeader&&!/Finding your next class|Loading today|Loading your week|Checking…|Loading messages|Preparing your month|Choosing today/.test(txt)){tDone=Date.now()-t0;break;}await p.waitForTimeout(200);}
const signinReqs=reqs.length;
const m=await p.evaluate(()=>({lcp:window.__lcp,cls:window.__cls}));
const body=(await p.locator('body').innerText()).slice(0,1500);
await p.screenshot({path:`../evidence/NF09-today-${tag}-${mode}.png`});
// navigate away and back
const menu=p.getByText('☰').first();
reqs.length=0;await p.reload();const t1=Date.now();let t1done=null;
while(Date.now()-t1<60000){const txt=await p.locator('body').innerText().catch(()=>'');if(/Good (morning|afternoon|evening)/.test(txt)&&!/Finding your next class|Loading today|Loading your week|Checking…|Loading messages|Preparing your month|Choosing today/.test(txt)){t1done=Date.now()-t1;break;}await p.waitForTimeout(200);}
const reloadReqs=reqs.filter(r=>/supabase/.test(r.u)).length;
const out={mode,email,tHeaderMs:tHeader,tTodayLoadedMs:tDone,signinRequests:signinReqs,supabaseReqsOnReload:reloadReqs,reloadReadyMs:t1done,...m,body:body.replace(/\n+/g,' | ').slice(0,700)};
console.log(JSON.stringify(out,null,1));fs.writeFileSync(`../evidence/NF09-today-${tag}-${mode}.json`,JSON.stringify(out,null,1));
fs.writeFileSync(`../evidence/NF09-today-${tag}-${mode}-reqs.txt`,reqs.map(r=>r.u.replace(/\?.*/,'').slice(0,140)).join('\n'));
await b.close();
