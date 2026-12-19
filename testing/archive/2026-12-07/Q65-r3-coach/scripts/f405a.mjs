// FIX-405 on student q.child: pause (double-tap confirm), resume, with GET refreshes delayed q.delay s. Counts write requests.
export default async function({page,L,log,q}){
  const id='FIX-405'; const child=q.get('child'); const delay=(+q.get('delay')||0)*1000; const writes=[]; let armed=false;
  page.on('request',r=>{ if(armed&&['POST','PATCH','DELETE','PUT'].includes(r.method())&&/supabase\.co\/rest/.test(r.url())) writes.push(r.method()+' '+r.url().replace(/^.*v1\//,'').slice(0,50)); });
  const h=async route=>{ if(armed&&route.request().method()==='GET'){ await new Promise(r=>setTimeout(r,delay)); } try{ await route.continue(); }catch{} };
  await page.route(/supabase\.co\/rest\/v1\/(students|enrolments|batches|enrolment_pauses|fee_invoice_balances)\?/,h);
  if(!q.get('noopen')){
  { const b=page.getByRole('button',{name:/^Back to students/}); if(await b.count()){ await b.click(); await page.waitForTimeout(1200);} }
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  { const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); } await page.waitForTimeout(800);
  await page.getByRole('button',{name:'View profile for '+child,exact:true}).click(); await page.waitForTimeout(2500);
  }
  async function step(name,openRe,confirmRe,noticeRe,fill){
    writes.length=0; if(openRe){ await page.getByRole('button',{name:openRe}).first().click(); await page.waitForTimeout(800); if(fill) await fill(); }
    const c=page.getByRole('button',{name:confirmRe}).first(); armed=true; const t0=Date.now(); await c.dblclick({delay:20,timeout:5000}).catch(async()=>{ await c.click().catch(()=>{}); });
    let ms=null; for(let i=0;i<150;i++){ const t=await L.text(page,3000); if(noticeRe.test(t)){ ms=Date.now()-t0; break; } await page.waitForTimeout(100); }
    const t=await L.text(page,3500); const dis=await page.locator('button,[role=button]').evaluateAll(es=>es.filter(e=>e.offsetParent&&/^(Archive|Edit student|Add batch|Back to students|Pause|Resume|Leave|Restore|Undo|Keep)/.test((e.getAttribute('aria-label')||e.innerText||'').trim())).map(e=>((e.getAttribute('aria-label')||e.innerText).trim().slice(0,22))+':'+((e.disabled||e.getAttribute('aria-disabled')==='true')?'disabled':'enabled')));
    log(`${name}: notice after ${ms} ms (GET refresh delayed ${delay/1000}s); write requests=${writes.length} [${writes.join(', ')}]; buttons ${dis.join(', ')}`);
    log('  notice text: '+t.split('\n').filter(x=>noticeRe.test(x)).slice(0,2).join(' | ')); await L.shot(page,id,q.get('tag')+'-'+name); armed=false; await page.waitForTimeout(delay+1500);
  }
  const S=q.get('step');
  if(S==='resume') await step('resume',null,/^Resume /,/is back in/);
  if(S==='pause') await step('pause',/^Pause /,/^Confirm pause/,/is paused in/);
  if(S==='leave') await step('leave',/^Leave /,/^Confirm leaving/,/leave|Leave/i,async()=>{ const f=page.getByLabel(/Last class date in/).first(); if(await f.count()) await f.fill(q.get('date')); else log('leave fields: '+JSON.stringify(await L.buttons(page)).slice(0,500)); });
  if(S==='undo') await step('undo-leave',null,/^Undo leaving/,/planned leave date was removed/);
  if(S==='archive') await step('archive-student',/^Archive /,/^Confirm archive/,/Student archived/);
  if(S==='barch') await step('archive-batch',/^Archive batch Q65 Clay B/,/^Confirm archive/,/archived\. Its students/);
  if(S==='brest') await step('restore-batch',null,/^Restore batch Q65 Clay B/,/is active again/);
  if(S==='restore') await step('restore-student',null,/^Restore /,/is back in your active list/);
  log('buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/Resume|Pause|Leave|Archive|Edit|Keep|Confirm/.test(b))));
}
