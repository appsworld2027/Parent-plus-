import {dd} from './att3.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); let H=null;
 p.on('request',r=>{ const h=r.headers(); if(!H&&h.authorization&&/supabase\.co\/rest/.test(r.url())) H={authorization:h.authorization,apikey:h.apikey,base:r.url().replace(/\/rest\/.*/,'')}; });
 await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await p.waitForTimeout(2000);
 const out=await p.evaluate(async H=>{ const hdr={authorization:H.authorization,apikey:H.apikey,'content-type':'application/json'}; const R=[];
  const rpc=async(n,b)=>{ const r=await fetch(H.base+'/rest/v1/rpc/'+n,{method:'POST',headers:hdr,body:JSON.stringify(b)}); return r.status+' '+(await r.text()).slice(0,140); };
  const rows=await (await fetch(H.base+'/rest/v1/coach_followups?select=id,title,status,outcome&order=created_at.asc&limit=400',{headers:hdr})).json();
  const closed=rows.find(r=>r.status==='closed'), open=rows.find(r=>r.status==='open');
  R.push('closed row: '+closed.title+' / '+closed.outcome);
  R.push('close closed item again (Done): '+await rpc('close_followup',{target_followup:closed.id,outcome_in:'Done'}));
  R.push('close open item with blank outcome: '+await rpc('close_followup',{target_followup:open.id,outcome_in:''}));
  R.push('close open item with unknown outcome: '+await rpc('close_followup',{target_followup:open.id,outcome_in:'Whatever'}));
  R.push('add blank title: '+await rpc('add_followup',{target_academy:open?.academy_id||'00000000-0000-0000-0000-000000000000',title_in:'  ',kind_in:'other',student_in:null,due_in:null}));
  R.push('add with random (other-academy) student id: '+await rpc('add_followup',{target_academy:(await (await fetch(H.base+'/rest/v1/academies?select=id',{headers:hdr})).json())[0].id,title_in:'x',kind_in:'other',student_in:'11111111-1111-1111-1111-111111111111',due_in:null}));
  R.push('direct table write (insert): '+await (async()=>{const r=await fetch(H.base+'/rest/v1/coach_followups',{method:'POST',headers:hdr,body:JSON.stringify({title:'direct',academy_id:(await (await fetch(H.base+'/rest/v1/academies?select=id',{headers:hdr})).json())[0].id})});return r.status+' '+(await r.text()).slice(0,100)})());
  const still=(await (await fetch(H.base+'/rest/v1/coach_followups?select=id&id=eq.'+open.id+'&status=eq.open',{headers:hdr})).json()).length; R.push('open item still open after refused closes: '+still);
  return R.join('\n'); },H);
 log(out);
 // signed-out
 const r=await p.evaluate(async H=>{ const r=await fetch(H.base+'/rest/v1/coach_followups?select=id&limit=5',{headers:{apikey:H.apikey}}); return r.status+' '+(await r.text()).slice(0,80); },H); log('anon read of coach_followups: '+r); }
