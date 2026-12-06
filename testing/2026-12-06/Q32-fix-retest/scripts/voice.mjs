// One voice recording through the app with the voice-draft response timed by Playwright page.route.
// MODE=none   : real server, no delay
// MODE=hold:N : forward to the real server at once, then hold the response until N s after the request (method for crossing 15 s / 45 s)
// MODE=late:N : hold the REQUEST N s before forwarding it to the real server (server finishes after the app gave up: residual case)
// ID = test id for screenshots; REC = recording seconds; AFTER = extra s to watch the screen after the first result
import * as L from './lib.mjs'; import fs from 'node:fs';
const ID=process.env.ID||'probe', MODE=process.env.MODE||'none', REC=+(process.env.REC||6), AFTER=+(process.env.AFTER||0);
const {browser,ctx,page}=await L.open();
const ev=[]; const T=L.trace(page,ev);
await L.home(page);
const [kind,nS]=MODE.split(':'); const N=+(nS||0)*1000;
if(kind!=='none') await page.route('**/functions/v1/voice-draft', async route=>{
  if(route.request().method()==='OPTIONS') return route.continue();
  const t0=Date.now(); ev.push(T()+` ROUTE ${MODE} intercepted`);
  if(kind==='late'){ await new Promise(r=>setTimeout(r,N)); ev.push(T()+' ROUTE forwarding to server now'); }
  let res; try{ res=await route.fetch({timeout:90000}); }catch(e){ ev.push(T()+' ROUTE fetch error '+e.message.split('\n')[0]); return; }
  const body=await res.text(); ev.push(T()+` ROUTE server answered ${res.status()} after ${Date.now()-t0} ms: ${body.slice(0,160)}`);
  if(kind==='hold'){ const w=N-(Date.now()-t0); if(w>0) await new Promise(r=>setTimeout(r,w)); }
  try{ await route.fulfill({response:res,body}); ev.push(T()+` ROUTE delivered to app at ${Date.now()-t0} ms`); }catch(e){ ev.push(T()+' ROUTE app no longer waiting: '+e.message.split('\n')[0]); }
});
await L.openSpeakFor(page,'Clay Juniors');
await L.shot(page,ID,'01-speak-start');
await page.getByRole('button',{name:'Start recording'}).click(); await page.waitForTimeout(REC*1000);
await page.getByRole('button',{name:/Stop/}).click(); const tStop=Date.now(); ev.push(T()+' STOP');
// sample the screen while waiting
const seen=[]; let last='';
for(let i=0;i<130;i++){ await page.waitForTimeout(1000); const tx=await L.text(page,4000); const k=(tx.match(/Saving your recording|Making a draft[^\n]*|The draft could not be made[^\n]*|Needs assigning[^\n]*|Approve and send in app|The draft was made but[^\n]*/g)||[]).join(' | ');
  if(k!==last){ seen.push(`+${Math.round((Date.now()-tStop)/1000)}s ${k}`); last=k; if(/could not be made|Needs assigning|Approve and send|The draft was made/.test(k)) await L.shot(page,ID,`02-at-${Math.round((Date.now()-tStop)/1000)}s`); }
  if(/could not be made|Needs assigning|Approve and send|The draft was made/.test(k) && !/Making a draft/.test(k)) break; }
console.log('SCREEN TIMELINE\n'+seen.join('\n'));
if(AFTER){ await page.waitForTimeout(AFTER*1000); await L.shot(page,ID,'03-after-wait'); }
console.log('FINAL UI\n'+await L.text(page,3000));
fs.writeFileSync(L.DIR+`scripts/../trace-${ID}.log`, ev.join('\n')+'\n\nSCREEN TIMELINE\n'+seen.join('\n'));
console.log('TRACE\n'+ev.join('\n'));
if(process.env.KEEP){ await new Promise(r=>setTimeout(r,1)); }
await ctx.storageState({path:L.STATE});
await browser.close();
