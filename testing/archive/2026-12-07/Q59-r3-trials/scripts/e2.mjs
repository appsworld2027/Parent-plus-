export default async function({page,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); await T.toBatch(page);
  const ev=[]; page.on('response',async r=>{ if(/enrol_trial_child/.test(r.url())) ev.push(r.status()+' '+(await r.text().catch(()=>'')).slice(0,200)+' REQ '+(r.request().postData()||'').slice(0,120)); });
  const al=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,220);
  const click=async(l)=>{ await page.getByRole('button',{name:l,exact:true}).click(); await page.waitForTimeout(3500); };
  const N='q59 Enrol Mia'; await T.tryAdd(page,{name:N,phone:'9000059061',note:'enrol journey 2'});
  await page.getByLabel('Proposed day and time for '+N,{exact:true}).fill('Saturday 5 pm'); await click('Propose a time for '+N); await click('Accept '+N); await click('Family said yes for '+N);
  await click('Enrol '+N); log('alert: '+await al()); log('rpc: '+ev.join(' || '));
  log('card row: '+(await T.card(page)).split('\n').filter(l=>l.startsWith(N+' · ')).join('/'));
}
