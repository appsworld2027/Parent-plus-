export default async function({page,ctx,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); await T.toBatch(page);
  const cnt=async(n)=>(await T.card(page)).split('\n').filter(l=>l.startsWith(n+' · ')).length;
  const sc=async(id,s)=>L.shot(page,id,s);
  let dialogs=0; page.on('dialog',async d=>{dialogs++; await d.dismiss();});
  // security probes
  const probes=['<script>alert(1)</script>',"Robert'); DROP TABLE students;--",'<img src=x onerror=alert(1)>','=1+1'];
  for(const [i,p] of probes.entries()){ const r=await T.tryAdd(page,{name:p,phone:i==0?'<script>alert(1)</script>':'9000059020',note:p}); log('probe',i,'saved='+r.saved,JSON.stringify(r.alerts).slice(0,120)); if(!r.saved) await T.cancelForm(page); }
  await page.waitForTimeout(1500); const t=await T.card(page); log('probe rows visible as text: '+probes.map(p=>t.includes(p)).join(','),' dialogs='+dialogs,' img onerror elements='+await page.locator('img[src="x"]').count()+' script tags in card='+await page.locator('script:not([src])').evaluateAll(e=>e.filter(x=>/alert\(1\)/.test(x.textContent||'')).length));
  await sc('trial-requests-X-006','01-probe-name'); 
  // double tap save
  await page.getByRole('button',{name:'Add a trial request',exact:true}).click(); await page.getByLabel('Trial child name',{exact:true}).fill('q59 Double Tap');
  await page.getByRole('button',{name:'Save trial request',exact:true}).dblclick(); await page.waitForTimeout(4000); log('double tap rows: '+await cnt('q59 Double Tap')); await sc('trial-requests-X-014','01-double-tap');
  // offline / 500 on save, then retry
  let mode='fail'; await page.route('**/rest/v1/rpc/log_trial_request*',r=> mode==='fail'? r.abort('failed') : r.continue());
  let r=await T.tryAdd(page,{name:'q59 Offline Save',phone:'',note:'q59 kept'}); log('offline save: saved='+r.saved+' '+JSON.stringify(r.alerts)+' name kept='+(await page.getByLabel('Trial child name',{exact:true}).inputValue().catch(()=>'')));
  await sc('coach-plus-trial-waitlist-X-016','01-trial-card-offline-save');
  mode='ok'; await page.getByRole('button',{name:'Save trial request',exact:true}).click(); await page.waitForTimeout(4000); log('after retry rows: '+await cnt('q59 Offline Save'));
  // 500 error
  await page.unroute('**/rest/v1/rpc/log_trial_request*'); await page.route('**/rest/v1/rpc/log_trial_request*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
  r=await T.tryAdd(page,{name:'q59 Err500',note:'x'}); log('500 save: saved='+r.saved+' '+JSON.stringify(r.alerts)); await sc('trial-requests-CP4.2-F','01-save-500'); await page.unroute('**/rest/v1/rpc/log_trial_request*');
  // lost response: server saves, answer lost
  await page.route('**/rest/v1/rpc/log_trial_request*',async r=>{ await r.fetch(); await r.abort('failed'); });
  r=await T.tryAdd(page,{name:'q59 Lost Reply',phone:'',note:''}); log('lost reply 1st: saved='+r.saved+' '+JSON.stringify(r.alerts)); await page.unroute('**/rest/v1/rpc/log_trial_request*');
  await page.getByRole('button',{name:'Save trial request',exact:true}).click(); await page.waitForTimeout(4500); log('after retry lost-reply rows: '+await cnt('q59 Lost Reply')); await sc('trial-requests-X-017','01-lost-reply-retry');
  // load failure
  await page.route('**/rest/v1/trial_requests*',r=>r.abort('failed'));
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(500); await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Open batch '+T.BATCH,exact:true}).click().catch(async()=>{ await page.getByRole('button',{name:'Batches',exact:true}).first().click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'Open batch '+T.BATCH,exact:true}).click(); });
  await page.waitForTimeout(8000); const t2=await page.locator('body').innerText(); const k=t2.indexOf('Trial requests'); log('load fail text: '+t2.slice(k,k+160).replace(/\n+/g,' | '));
  await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await sc('coach-plus-trial-waitlist-X-019','01-trial-card-load-fail');
  await page.unroute('**/rest/v1/trial_requests*'); await page.getByRole('button',{name:'Try again',exact:true}).click().catch(()=>log('no Try again')); await page.waitForTimeout(5000); log('after Try again: '+(await T.card(page)).slice(0,200).replace(/\n+/g,' | '));
  log('dialogs total '+dialogs);
}
