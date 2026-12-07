export default async function({page,L,log,q}){
  const T=await import('./tl.mjs?v='+Date.now()); const id='FIX-5901';
  await page.getByRole('button',{name:'Back to batches',exact:true}).click().catch(()=>{}); await page.waitForTimeout(1000);
  await T.toBatch(page).catch(async()=>{ await page.getByRole('button',{name:'Open batch Clay Juniors',exact:true}).click(); await page.waitForTimeout(2000); });
  const al=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,300);
  const click=async(l,last)=>{ const b=page.getByRole('button',{name:l,exact:true}); await (last?b.last():b.first()).click(); await page.waitForTimeout(3500); };
  const N='Tara Test'; const r=await T.tryAdd(page,{name:N,phone:'9000066001',note:'same name again'}); log('add dup: '+JSON.stringify(r));
  await page.getByLabel('Proposed day and time for '+N,{exact:true}).last().fill('Sunday 9 am'); await click('Propose a time for '+N,true); await click('Accept '+N,true); await click('Family said yes for '+N,true);
  log('same-name warning shown: '+/A child with this name already exists/.test(await page.locator('body').innerText()));
  await click('Enrol '+N,true); log('enrol without confirm: '+await al()); await page.getByText('Parent confirmed joining?',{exact:false}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,'03-same-name-refusal');
}
