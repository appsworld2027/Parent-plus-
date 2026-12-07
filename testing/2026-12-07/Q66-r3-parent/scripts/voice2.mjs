// coach: Speak feedback with a faulted voice-draft call (page.route, my browser only).
// q.mode: late<N> = hold the request N s, then forward to the real server (app gives up at its own 45 s budget, server still finishes);
//         fail = answer 502 PROVIDER without calling the server; after the first failure q.unroute=1 removes the route before Try again.
// q.id, q.rec seconds, q.wait = seconds to wait after the app shows failure before Try again.
export default async function({page,L,log,q}){
  const id=q.get('id'); const mode=q.get('mode'); const ev=[]; const T=()=>new Date().toISOString().slice(11,23); let noteId=null; let calls=0;
  page.on('request',r=>{ const u=r.url(); if(/rpc\/create_voice_note/.test(u)&&r.method()==='POST') ev.push(T()+' REQ create_voice_note (new recording)'); if(/functions\/v1\/voice-draft/.test(u)&&r.method()==='POST'){ ev.push(T()+' REQ voice-draft '+(r.postData()||'').slice(0,80)); try{ noteId=JSON.parse(r.postData()).note; }catch{} } });
  const handler=async route=>{ if(route.request().method()==='OPTIONS') return route.continue(); calls++; const t0=Date.now();
    if(mode==='fail'){ ev.push(T()+' ROUTE forced 502 PROVIDER (call '+calls+')'); return route.fulfill({status:502,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{"code":"PROVIDER"}'}); }
    const N=+mode.replace('late','')*1000; ev.push(T()+' ROUTE holding '+N/1000+' s'); await new Promise(r=>setTimeout(r,N)); ev.push(T()+' ROUTE forwarding to the real server');
    let res; try{ res=await route.fetch({timeout:120000}); }catch(e){ ev.push(T()+' ROUTE fetch error '+e.message.split('\n')[0]); return; }
    const body=await res.text(); ev.push(T()+' ROUTE server answered '+res.status()+' after '+(Date.now()-t0)+' ms: '+body.slice(0,120));
    try{ await route.fulfill({response:res,body}); ev.push(T()+' ROUTE delivered'); }catch(e){ ev.push(T()+' ROUTE app no longer waiting: '+e.message.split('\n')[0]); } };
  await page.route('**/functions/v1/voice-draft',handler);
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Speak feedback',exact:true}).first().click(); await page.getByRole('button',{name:'Start recording'}).waitFor();
  if(q.get('chip')) await page.getByRole('button',{name:'Speak about '+q.get('chip')}).click();
  await page.getByRole('button',{name:'Start recording'}).click(); await page.waitForTimeout((+q.get('rec')||4)*1000);
  await page.getByRole('button',{name:/Stop/}).click(); const ts=Date.now(); ev.push(T()+' STOP');
  const RX=/could not be made|We could not turn|Needs assigning|Approve and send in app|was made but/;
  for(let i=0;i<130;i++){ await page.waitForTimeout(1000); const t=await L.text(page,5000); if(RX.test(t)&&!/Making a draft|Saving your/.test(t)) break; }
  log('first result after '+Math.round((Date.now()-ts)/1000)+' s'); await L.shot(page,id,'01-first-result'); log((await L.text(page,2000)).split('\n').filter(l=>RX.test(l)||/Try again|Delete|Type instead|kept/.test(l)).join(' | '));
  const w=+q.get('wait')||0; if(w){ log('waiting '+w+' s so the server can finish'); await page.waitForTimeout(w*1000); }
  if(q.get('unroute')){ await page.unroute('**/functions/v1/voice-draft',handler); ev.push(T()+' ROUTE removed'); }
  const b=page.getByRole('button',{name:'Try again'}); if(await b.count()){ ev.push(T()+' CLICK Try again'); const tr=Date.now(); await b.click();
    for(let i=0;i<120;i++){ await page.waitForTimeout(1000); const t=await L.text(page,5000); if(RX.test(t)&&!/Making a draft|Saving your/.test(t)) break; }
    log('after Try again: '+Math.round((Date.now()-tr)/1000)+' s'); await L.shot(page,id,'02-after-try-again'); log((await L.text(page,2500)).split('\n').slice(0,40).join(' | ')); }
  else log('no Try again button');
  log('noteId='+noteId+' voice-draft calls through route='+calls); log(ev.join('\n'));
}
