// node perf.mjs <normal|fast3g>  big-data coach (500 students, 20 batches, 12 months attendance; SQL fixture) -> settle times, counts
import {launch,BASE,DIR,EMAIL,PW} from './lib.mjs'; import fs from 'node:fs';
const mode=process.argv[2]||'normal';
const b=await launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
const cons=[]; let reqs=0; p.on('request',()=>reqs++); p.on('console',m=>{if(m.type()==='error')cons.push(m.text().slice(0,150))}); p.on('response',r=>{if(r.status()>=400)cons.push('HTTP '+r.status()+' '+r.url().slice(0,110))});
if(mode==='fast3g'){ const c=await ctx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8,uploadThroughput:750e3/8}); }
const out=[];
async function settle(name,t0,extra={}){ await p.waitForTimeout(250);
 await p.waitForFunction(()=>!/Loading|Checking…|Opening your workspace/.test(document.body.innerText),null,{timeout:40000}).catch(()=>console.log('still loading 40s',name));
 const ms=Date.now()-t0; const txt=await p.locator('body').innerText();
 const counts=(txt.match(/\d[\d,]* (children|students|batches|classes|families|invoices|items|marked|present|absent)[^\n]{0,30}/g)||[]).slice(0,8);
 const rows=await p.evaluate(()=>[...document.querySelectorAll('[aria-label^="View profile for"]')].length);
 const f=`${DIR}/screenshots/Q44-PERF-${name}--${mode}.png`; await p.screenshot({path:f});
 out.push({screen:name,mode,settle_ms:ms,requests:reqs,counts,profileRows:rows,shot:'screenshots/'+f.split('/').pop(),...extra}); reqs=0;
 console.log(name,ms,'ms',counts.join(' ; '),'rows',rows); }
let t0=Date.now(); await p.goto(BASE+'/coach/signin',{waitUntil:'domcontentloaded'}); await p.getByLabel('Email address',{exact:true}).waitFor({timeout:60000}); await settle('signin-screen',t0);
await p.getByLabel('Email address',{exact:true}).fill(EMAIL('big')); await p.getByLabel('Password',{exact:true}).fill(PW);
reqs=0; t0=Date.now(); await p.getByRole('button',{name:/^Sign in$/}).first().click();
await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); await settle('today',t0);
async function tab(n){ reqs=0; const t=Date.now(); await p.getByRole('tab',{name:n,exact:true}).click(); await settle(n.toLowerCase(),t); }
await tab('Schedule'); await tab('Post'); await tab('Students');
// scroll the student list to the end
await p.mouse.wheel(0,200000); await p.waitForTimeout(1500); await p.keyboard.press('End'); await p.waitForTimeout(1000);
const lastNames=await p.evaluate(()=>[...document.querySelectorAll('[aria-label^="View profile for"]')].slice(-2).map(e=>e.getAttribute('aria-label')));
out.push({screen:'students-scrolled',lastNames}); console.log('last',lastNames);
await p.screenshot({path:`${DIR}/screenshots/Q44-PERF-students-end--${mode}.png`});
// search
try{ reqs=0; t0=Date.now(); await p.getByLabel('Search students',{exact:true}).fill('Child 499'); await p.getByRole('button',{name:'Search',exact:true}).click(); await settle('students-search',t0);}catch(e){console.log('search fail',e.message.slice(0,80))}
try{ reqs=0; t0=Date.now(); await p.getByRole('button',{name:/^View profile for Fictional Child 499/}).first().click(); await settle('student-profile',t0);}catch(e){console.log('profile fail',e.message.slice(0,80))}
await tab('Fees');
await tab('Today');
// attendance for a big batch class today
try{ reqs=0; t0=Date.now(); await p.getByRole('button',{name:/^Open attendance for Q44 Big Batch/}).first().click(); await settle('attendance',t0);
 reqs=0; t0=Date.now(); await p.getByRole('button',{name:'Mark all present'}).click(); await p.waitForTimeout(200);
 await p.getByRole('button',{name:'Save attendance to class'}).click(); await p.waitForFunction(()=>/Saved|saved/.test(document.body.innerText),null,{timeout:30000}).catch(()=>{}); out.push({screen:'attendance-save',action_ms:Date.now()-t0}); console.log('save',Date.now()-t0);
 await p.screenshot({path:`${DIR}/screenshots/Q44-PERF-attendance-saved--${mode}.png`});
}catch(e){console.log('att fail',e.message.slice(0,80))}
const MENU=[['families','Families'],['path','My Teaching Path'],['cards','Child cards'],['class-page','My Class Page'],['my-week','My Week'],['quick-start','Quick start'],['reports','Reports'],['messages','Messages and announcements'],['updates','Updates'],['trials','Trials'],['batches','Batches'],['profile','Profile and verification'],['listing','Listing'],['staff','Staff and roles'],['support','Support and safety'],['settings','Settings and account'],['activity','Activity history']];
for(const [n,l] of MENU){ try{ await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(500); await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(600);
 reqs=0; t0=Date.now(); await p.getByRole('button',{name:l}).first().click({timeout:8000}); await settle(n,t0);}catch(e){console.log('menu fail',n,e.message.slice(0,80))} }
fs.writeFileSync(`${DIR}/data/perf-big-${mode}.json`,JSON.stringify({out,console:[...new Set(cons)].slice(0,40)},null,1));
await b.close();
