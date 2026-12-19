// coach: Post update: save draft, save feedback, then Review and share with every Supabase request delayed q.delay s (my browser only)
export default async function({page,L,log,q}){
  const id='core-feedback-observations-X-002'; const delay=(+q.get('delay')||5)*1000; let armed=false; let delayed=0;
  await page.route(/supabase\.co\/(rest|functions)\/v1\//,async route=>{ if(armed&&route.request().method()!=='OPTIONS'){ delayed++; await new Promise(r=>setTimeout(r,delay)); } try{ await route.continue(); }catch{} });
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(1500);
  const s=page.getByRole('button',{name:'Start a new update',exact:true}); if(await s.count()) await s.click().catch(()=>{});
  await page.getByLabel('Feedback batch',{exact:true}).selectOption({label:'Clay Juniors'}); await page.waitForTimeout(1500);
  await page.getByLabel('Observation text',{exact:true}).fill('Rolled a smooth ball today (fictional note for Q61).');
  let steps=[]; await page.getByRole('button',{name:'Save draft to workspace',exact:true}).click(); await page.waitForTimeout(4000); steps.push('Save draft to workspace'); log('after draft: '+(await L.text(page,4000)).split('\n').filter(l=>/saved|draft|revision|recorded/i.test(l)).slice(0,5).join(' | '));
  await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(4000); steps.push('Save feedback'); log('after save: '+(await L.text(page,4000)).split('\n').filter(l=>/saved|recorded|revision|Review and share/i.test(l)).slice(0,6).join(' | '));
  const rb=page.getByRole('button',{name:'Review and share to Parent'}); await rb.scrollIntoViewIfNeeded(); await L.shot(page,id,'01-before-review');
  armed=true; const t0=Date.now(); await rb.click(); steps.push('Review and share to Parent');
  for(const ms of [500,1500,3000]){ await page.waitForTimeout(Math.max(0,ms-(Date.now()-t0))); const t=await L.text(page,6000); log('t='+(Date.now()-t0)+'ms spinner/plain-line: '+(t.split('\n').filter(l=>/Loading|Opening|Preparing|review/i.test(l)).slice(0,4).join(' | '))+'; spinner element: '+(await page.locator('[role=progressbar],[aria-busy=true]').count())); await L.shot(page,id,'02-loading-'+ms+'ms'); }
  for(let i=0;i<40;i++){ await page.waitForTimeout(1000); const t=await L.text(page,6000); if(/Publish|Share to Parent|Who will see|audience/i.test(t)&&!/Loading the review/i.test(t)) break; }
  armed=false; log('review visible after '+(Date.now()-t0)+' ms; delayed requests='+delayed); log((await L.text(page,6000)).split('\n').filter(l=>/review|share|Publish|Ria|Aarav|Kiara|Parent/i.test(l)).slice(0,14).join(' | ')); await L.shot(page,id,'03-review-open'); log('steps before a parent sees anything so far: '+steps.join(' > '));
}
