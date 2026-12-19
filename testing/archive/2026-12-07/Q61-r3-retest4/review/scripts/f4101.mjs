// QA-DEF-4101 fault injection on the roster request (students list with proficiency) in MY browser only. q.mode = abort1 | stall | err500
export default async function({page,L,log,q}){
  const mode=q.get('mode'); const id='QA-DEF-4101'; let calls=0; const times=[]; const T0=Date.now();
  const match=/rest\/v1\/students\?select=id%2Cname%2Cage_years%2Carchived_at%2Cprofic/;
  const handler=async route=>{ const r=route.request(); if(r.method()==='OPTIONS') return route.continue(); calls++; const n=calls; times.push(`call ${n} at +${Date.now()-T1} ms`);
    if(mode==='abort1'){ if(n===1) return route.abort('connectionreset'); return route.continue(); }
    if(mode==='stall'){ await new Promise(res=>setTimeout(res,45000)); try{ return await route.continue(); }catch{ return; } }
    if(mode==='err500'){ return route.fulfill({status:500,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({code:'XX000',message:'QA fault injected 500 with a server code',details:null,hint:null})}); } };
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(500);
  await page.getByRole('tab',{name:'Students',exact:true}).click(); { const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{}); } await page.waitForTimeout(6000);
  await page.route(match,handler); calls=0; times.length=0; const T1=Date.now(); await page.getByRole('button',{name:'Refresh roster',exact:true}).click();
  const t0=T1; const seen=[]; let done=null;
  await page.waitForTimeout(800);
  for(let i=0;i<110;i++){ await page.waitForTimeout(1000); const t=await L.text(page,3000); const err=/roster could not be loaded|Reference: PP-/.test(t); const idle=await page.getByRole('button',{name:'Refresh roster',exact:true}).isEnabled().catch(()=>false); if(err||idle){ done=(err?'ERROR shown':'LOADED, idle'); if(i%1==0) seen.push(`+${i+1}s ${done}`); break; } }
  const t=await L.text(page,3000); log(`MODE ${mode}: result=${done||'STILL LOADING after 110 s'} after ${Math.round((Date.now()-t0)/1000)} s; roster requests seen by route=${calls} (${times.join('; ')})`);
  log('screen: '+t.split('\n').filter(l=>/roster|Reference|Refresh|Loading|children|Add a student|Roster/i.test(l)).slice(0,8).join(' | '));
  log('buttons enabled: AddStudent='+(await page.getByRole('button',{name:'Add a student',exact:true}).isEnabled().catch(()=>'n/a'))+' Refresh='+(await page.getByRole('button',{name:'Refresh roster',exact:true}).isEnabled().catch(()=>'n/a')));
  await L.shot(page,id,'fault-'+mode+'-result');
  await page.unroute(match,handler);
  if(/ERROR/.test(done||'')){ await page.getByRole('button',{name:'Refresh roster',exact:true}).click(); await page.waitForTimeout(6000); log('after unroute + Refresh roster: '+((await page.getByRole('button',{name:/View profile for/}).count())>0?'roster loads':'no rows')); await L.shot(page,id,'fault-'+mode+'-after-refresh'); }
}
