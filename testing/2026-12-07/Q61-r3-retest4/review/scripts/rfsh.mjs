export default async function({page,L,log,q}){
  const ev=[]; const T0=Date.now(); const T=()=>String(Date.now()-T0).padStart(6);
  page.on('response',async r=>{ if(/supabase\.co\/rest/.test(r.url())) ev.push(T()+' RESP '+r.status()+' '+r.url().replace(/^https:\/\/[^/]+\/rest\/v1\//,'').slice(0,70)); });
  page.on('requestfailed',r=>{ if(/supabase\.co/.test(r.url())) ev.push(T()+' FAIL '+r.failure()?.errorText+' '+r.url().replace(/^https:\/\/[^/]+\/rest\/v1\//,'').slice(0,70)); });
  await page.getByRole('button',{name:'Refresh roster',exact:true}).click(); 
  for(let i=0;i<60;i++){ await page.waitForTimeout(1000); const t=await L.text(page,3000); if(!/could not be loaded/.test(t)&&/Roster3 Test/.test(t)) { log('loaded after '+(i+1)+' s'); break; } if(i==59) log('still failing after 60 s'); }
  log((await L.text(page,2000)).split('\n').slice(0,12).join(' | ')); log(ev.join('\n')); await L.shot(page,'QA-DEF-4101','a3-after-refresh');
}
