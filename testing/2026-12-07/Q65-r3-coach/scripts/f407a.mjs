// FIX-407 void with response delayed q.delay s (route.continue after wait) on invoice of q.who. q.abort=1: also report error state then unroute
export default async function({page,L,log,q}){
  const id='FIX-407'; const delay=(+q.get('delay'))*1000; const who=q.get('who'); const tag=q.get('tag'); const ev=[]; const T0=Date.now(); let n=0;
  await L.openInv(page,who);
  const h=async route=>{ const r=route.request(); if(r.method()==='OPTIONS') return route.continue(); n++; ev.push(`void-ish request ${n} ${r.url().replace(/^.*rpc\//,'')} at +${Date.now()-T0} ms`); await new Promise(res=>setTimeout(res,delay)); try{ await route.continue(); }catch(e){ ev.push('continue failed: '+String(e).slice(0,60)); } };
  await page.getByLabel('Reason (required)').fill('Duplicate enrolment Q65 test '+tag); await page.getByRole('button',{name:'Void invoice',exact:true}).click(); await page.waitForTimeout(1200);
  await page.route(/rest\/v1\/rpc\/[a-z_]*void[a-z_]*/,h);
  const t1=Date.now(); await page.getByRole('button',{name:/Confirm fee save/}).click();
  let res='none'; for(let i=0;i<75;i++){ await page.waitForTimeout(1000); const t=await L.text(page,2500); if(/Invoice voided|Voided invoice/.test(t)){ res='VOID SHOWN'; break; } if(/Reference: PP-|did not finish|timed out|Could not reach|could not be saved/i.test(t)){ res='ERROR '+t.split('\n').filter(l=>/Reference|did not finish|timed out|Could not|could not/i.test(l)).slice(0,3).join(' / '); break; } }
  log(`${who}: delay ${delay/1000}s -> ${res} after ${Math.round((Date.now()-t1)/1000)} s; ${ev.join('; ')}; load ${(await import('node:os')).loadavg()[0].toFixed(2)}`);
  log((await L.text(page,2500)).replace(/\n/g,' | ').slice(0,900)); log(JSON.stringify((await L.buttons(page)).slice(0,25))); await L.shot(page,id,'void-'+tag);
  if(q.get('keep')){ globalThis.__h=h; } else await page.unroute(/rest\/v1\/rpc\/[a-z_]*void[a-z_]*/,h);
}
