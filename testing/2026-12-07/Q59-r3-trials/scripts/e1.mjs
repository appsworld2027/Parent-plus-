export default async function({page,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); await T.toBatch(page);
  const row=async(n)=>(await T.card(page)).split('\n').filter(l=>l.startsWith(n+' · ')).join('/');
  const al=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,220);
  const click=async(l)=>{ await page.getByRole('button',{name:l,exact:true}).click(); await page.waitForTimeout(3500); };
  const N='q59 Enrol Tara'; await T.tryAdd(page,{name:N,phone:'9000059060',note:'enrol journey'});
  log('enrol btn before accept: '+await page.getByRole('button',{name:'Enrol '+N,exact:true}).count());
  await page.getByLabel('Proposed day and time for '+N,{exact:true}).fill('Saturday 4 pm'); await click('Propose a time for '+N); await click('Accept '+N);
  log('accepted: '+await row(N)+' enrol btn='+await page.getByRole('button',{name:'Enrol '+N,exact:true}).count()+' (before family reply)');
  await click('Family said yes for '+N); log('after family yes: '+await al()+' enrol btn='+await page.getByRole('button',{name:'Enrol '+N,exact:true}).count());
  await page.getByLabel('Guardian name for '+N+' (optional)',{exact:true}).fill('q59 Parent Test'); await L.shot(page,'trial-enrolment-Q7-008','01-ready-to-enrol');
  await click('Enrol '+N); log('enrolled: '+await al()+' row='+await row(N)); await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'trial-enrolment-Q7-007','01-enrolled'); await L.shot(page,'trial-enrolment-Q7-009','01-enrolled');
  const body=await page.locator('body').innerText(); log('student listed in batch: '+/q59 Enrol Tara/.test(body.split('Students in this batch')[1]||''));
  // same name second request
  await T.tryAdd(page,{name:N,phone:'9000059060',note:'same name again'}); await page.getByLabel('Proposed day and time for '+N,{exact:true}).last().fill('Sunday 9 am'); 
  const prop=page.getByRole('button',{name:'Propose a time for '+N,exact:true}); await prop.last().click(); await page.waitForTimeout(3500); await page.getByRole('button',{name:'Accept '+N,exact:true}).last().click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Family said yes for '+N,exact:true}).last().click(); await page.waitForTimeout(3500);
  log('same-name warning: '+/A child with this name already exists/.test(await page.locator('body').innerText()));
  await page.getByRole('button',{name:'Enrol '+N,exact:true}).last().click(); await page.waitForTimeout(2000); log('enrol w/o confirm: '+await al()); await page.getByText('Parent confirmed joining?',{exact:false}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'trial-enrolment-Q7-001','01-same-name-guard');
  // waitlisted seat offer flow
  log('offer seat btns: '+(await T.btns(page)).filter(b=>/Offer seat/.test(b)).join(' ; '));
}
