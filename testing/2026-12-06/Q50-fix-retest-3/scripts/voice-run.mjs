// Run through driver.mjs. Params from the JSON file named in env-free way: scratchpad params.json
// {id, mode: none | hold:N | late:N, rec: seconds, after: seconds}
// hold:N = forward voice-draft to the real server at once, deliver its answer to the app N s after the request (Playwright page.route)
// fail   : answer 502 without calling the server (control for the storage read)
// late:N = keep the request N s before forwarding it to the real server (the server finishes after the app gave up)
import fs from 'node:fs';
export default async function({page,L,log}){
  const P=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/q50/params.json','utf8'));
  const ID=P.id, MODE=P.mode||'none', REC=P.rec||5;
  const ev=[]; const T=L.trace(page,ev);
  let H=null; page.on('request',r=>{ const h=r.headers(); if(!H&&h.authorization&&/supabase\.co\/rest/.test(r.url())) H={authorization:h.authorization,apikey:h.apikey,base:r.url().replace(/\/rest\/.*/,'')}; });
  // Read-only: which audio files can this coach still see in bucket voice-notes (Storage list API with the app's own session)
  const listAudio=async(academy)=>H? page.evaluate(async([H,academy])=>{ const r=await fetch(H.base+'/storage/v1/object/list/voice-notes',{method:'POST',headers:{authorization:H.authorization,apikey:H.apikey,'content-type':'application/json'},body:JSON.stringify({prefix:academy,limit:100})}); return r.status+' '+(await r.text()).slice(0,1500); },[H,academy]) : 'no auth header seen';
  const [kind,nS]=MODE.split(':'); const N=+(nS||0)*1000;
  if(kind!=='none') await page.route('**/functions/v1/voice-draft', async route=>{
    if(route.request().method()==='OPTIONS') return route.continue();
    const t0=Date.now(); ev.push(T()+` ROUTE ${MODE} intercepted`);
    if(kind==='fail'){ ev.push(T()+' ROUTE forced 502 (control: draft not made, audio must stay)'); return route.fulfill({status:502,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{"code":"PROVIDER"}'}); }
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
  const seen=[]; let last='';
  const RX=/Saving your recording|Making a draft[^\n]*|The draft could not be made[^\n]*|Needs assigning[^\n]*|Approve and send in app|The draft was made but[^\n]*/g;
  for(let i=0;i<130;i++){ await page.waitForTimeout(1000); const tx=await L.text(page,5000); const k=(tx.match(RX)||[]).join(' | ');
    if(k!==last){ const s=Math.round((Date.now()-tStop)/1000); seen.push(`+${s}s ${k}`); last=k; if(/could not be made|Needs assigning|Approve and send|The draft was made/.test(k)) await L.shot(page,ID,`02-result-at-${s}s`); }
    if(/could not be made|Needs assigning|Approve and send|The draft was made/.test(k) && !/Making a draft|Saving your/.test(k)) break; }
  log('SCREEN TIMELINE (from Stop)\n'+seen.join('\n'));
  if(P.after){ await page.waitForTimeout(P.after*1000); await L.shot(page,ID,'03-after-wait'); }
  log('FINAL UI\n'+await L.text(page,3000));
  if(P.academy){ log('STORAGE LIST after wait: '+await listAudio(P.academy)); }
  if(P.unrouteBeforeRetry){ await page.unroute('**/functions/v1/voice-draft'); ev.push(T()+' ROUTE removed: Try again goes straight to the server'); }
  if(P.tryAgain){ const b=page.getByRole('button',{name:'Try again'}); if(await b.count()){ ev.push(T()+' TRY AGAIN'); await b.click(); await L.waitIdle(page); await page.waitForTimeout(2000); await L.shot(page,ID,'04-after-try-again'); log('AFTER TRY AGAIN\n'+await L.text(page,3000)); } else log('no Try again button'); }
  if(P.today){ await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(6000); await L.shot(page,ID,'05-today'); log('TODAY\n'+await L.text(page,3000)); }
  fs.writeFileSync(L.DIR+`scripts/traces/trace-${ID}.log`, ev.join('\n')+'\n\nSCREEN TIMELINE (from Stop)\n'+seen.join('\n')+'\n');
  log('TRACE\n'+ev.join('\n'));
}
