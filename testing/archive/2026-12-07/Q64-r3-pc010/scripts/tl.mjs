// shared helpers for trial card work (coach shared account, batch "q59 Trials Batch")
export const BATCH='q59 Trials Batch';
export const btns=async(page)=>page.locator('button,[role=button],[role=tab],[role=checkbox],input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,60)));
export async function toBatch(page){
  if(await page.getByRole('button',{name:'Add a trial request',exact:true}).count()+await page.getByRole('button',{name:'Save trial request',exact:true}).count()) return;
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200);
  if(!await page.getByRole('button',{name:'Open batch '+BATCH,exact:true}).count()){ await page.getByRole('button',{name:'Batches',exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(1500); }
  for(let i=0;i<3&&!await page.getByRole('button',{name:'Open batch '+BATCH,exact:true}).count();i++){ await page.getByRole('button',{name:'Refresh roster',exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(5000); }
  await page.getByRole('button',{name:'Open batch '+BATCH,exact:true}).click(); await page.getByRole('button',{name:'Add a trial request',exact:true}).waitFor({timeout:30000});
  await page.waitForTimeout(1500);
}
export async function card(page){ const t=await page.locator('body').innerText(); const i=t.indexOf('Trial requests\n'); const j=t.indexOf('Add existing students'); return t.slice(i<0?0:i, j<0?undefined:j); }
// returns {saved, error, notice}
export async function tryAdd(page,{name='',phone='',note=''}){
  if(!await page.getByRole('button',{name:'Save trial request',exact:true}).count()){ await page.getByRole('button',{name:'Add a trial request',exact:true}).click(); await page.waitForTimeout(300); }
  await page.getByLabel('Trial child name',{exact:true}).fill(name); await page.getByLabel('Trial guardian phone',{exact:true}).fill(phone); await page.getByLabel('Trial note',{exact:true}).fill(note);
  await page.getByRole('button',{name:'Save trial request',exact:true}).click();
  for(let i=0;i<20;i++){ await page.waitForTimeout(500); if(await page.getByRole('button',{name:'Add a trial request',exact:true}).count()) break; const e=page.locator('[role=alert]').filter({hasText:/Enter|Keep|Phone|could not|Could not/}); if(await e.count()) break; }
  const saved=!!await page.getByRole('button',{name:'Add a trial request',exact:true}).count();
  const alerts=await page.locator('[role=alert]').allInnerTexts();
  return {saved,alerts:alerts.map(a=>a.replace(/\n+/g,' ').slice(0,160)).filter(a=>!/Signed in|connected/.test(a))};
}
export async function cancelForm(page){ const b=page.getByRole('button',{name:'Cancel',exact:true}); if(await b.count()) await b.click(); await page.waitForTimeout(300); }
