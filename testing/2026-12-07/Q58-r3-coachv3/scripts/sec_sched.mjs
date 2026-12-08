import * as H from './h5.mjs'; import fs from 'node:fs';
export default async function({coach:A,pages,L,log,q}){
  const tok=async(p)=>p.evaluate(()=>{ for(const s of [sessionStorage,localStorage]) for(const k of Object.keys(s)){ if(/auth-token|supabase/.test(k)){ try{ const j=JSON.parse(s.getItem(k)); if(j.access_token) return j.access_token; if(j.currentSession) return j.currentSession.access_token; }catch{} } } return null; });
  let anon=null; const T={}; const grab=(k,p)=>p.on('request',r=>{ const h=r.headers(); if(h['apikey']) anon=h['apikey']; const a=h['authorization']; if(a&&/rest\/v1/.test(r.url())&&a.length>300) T[k]=a.replace(/^Bearer /,''); });
  grab('A',A); grab('2',pages.coach2); grab('P',pages.parent);
  for(const p of [A,pages.coach2,pages.parent]){ await p.reload({waitUntil:'networkidle'}).catch(()=>{}); await p.waitForTimeout(4000); }
  const tA=T.A,t2=T['2'],tP=T.P; log('tokens: coach1='+!!tA+' coach2='+!!t2+' parent='+!!tP+' anon='+!!anon);
  const base='https://zcgcnycnanqkbdlwojln.supabase.co'; const AC1='9abcc822-f58a-448e-9e86-f549d8904a3f';
  const call=async(label,t,path,opt={})=>{ const r=await fetch(base+path,{method:opt.method||'GET',headers:{apikey:anon,Authorization:'Bearer '+(t||anon),'Content-Type':'application/json',Prefer:'return=representation'},body:opt.body}); const tx=await r.text(); const n=(()=>{try{const j=JSON.parse(tx);return Array.isArray(j)?j.length:'obj'}catch{return 'x'}})(); const line=`${label}: HTTP ${r.status} rows=${n} ${tx.slice(0,110).replace(/\s+/g,' ')}`; log(line); fs.appendFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q58/testing/2026-12-07/Q58-r3-coachv3/logs/sec-sched.txt',line+'\n'); return r.status; };
  fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q58/testing/2026-12-07/Q58-r3-coachv3/logs/sec-sched.txt','REST probes coach_private_lessons (own two academies only), '+new Date().toISOString()+'\n');
  const P='/rest/v1/coach_private_lessons';
  await call('owner coach1 GET',tA,P+`?select=id,place&academy_id=eq.${AC1}`);
  await call('SIGNED-OUT GET',null,P+`?select=id&academy_id=eq.${AC1}`);
  await call('OTHER ACADEMY coach2 GET',t2,P+`?select=id&academy_id=eq.${AC1}`);
  await call('PARENT GET',tP,P+`?select=id&academy_id=eq.${AC1}`);
  const row={academy_id:AC1,lesson_date:'2026-12-20',start_time:'08:00',end_time:'08:30',place:'intruder'};
  await call('OTHER ACADEMY coach2 POST into coach1 academy',t2,P,{method:'POST',body:JSON.stringify(row)});
  await call('SIGNED-OUT POST',null,P,{method:'POST',body:JSON.stringify(row)});
  await call('PARENT POST',tP,P,{method:'POST',body:JSON.stringify(row)});
  await call('OWNER POST 5000-char place (server check)',tA,P,{method:'POST',body:JSON.stringify({...row,place:'q'.repeat(5000),start_time:'07:00',end_time:'07:30'})});
}
