export default async function({page,L,log,q}){
  const T=await import('./tl.mjs?v='+Date.now()); await T.toBatch(page);
  const row=async(n)=>(await T.card(page)).split('\n').filter(l=>l.startsWith(n+' · ')).join('/');
  const al=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,260);
  const click=async(l)=>{ await page.getByRole('button',{name:l,exact:true}).click(); await page.waitForTimeout(3500); };
  const N=q.get('n'); const id='FIX-5901';
  log('batch card text: '+(await T.card(page)).slice(0,300).replace(/\n/g,' | '));
  const r=await T.tryAdd(page,{name:N,phone:q.get('ph'),note:'q66 enrol journey'}); log('add: '+JSON.stringify(r));
  await page.getByLabel('Proposed day and time for '+N,{exact:true}).fill('Saturday 4 pm'); await click('Propose a time for '+N); await click('Accept '+N);
  log('accepted: '+await row(N)+' alerts='+await al());
  await click('Family said yes for '+N); log('after family yes: '+await al());
  await page.getByLabel('Guardian name for '+N+' (optional)',{exact:true}).fill('Q66 Parent Test'); await L.shot(page,id,'01-ready-to-enrol-'+N.split(' ')[0]);
  await click('Enrol '+N); log('enrol result alerts: '+await al()+' | row='+await row(N));
  await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,'02-after-enrol-'+N.split(' ')[0]);
  const body=await page.locator('body').innerText(); log('student listed in batch: '+/Tara Test/.test(body.split('Students in this batch')[1]||body));
}
