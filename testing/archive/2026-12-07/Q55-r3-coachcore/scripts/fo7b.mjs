import {dd} from './att3.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); let H=null;
 p.on('request',r=>{ const h=r.headers(); if(!H&&h.authorization&&/supabase\.co\/rest/.test(r.url())) H={authorization:h.authorization,apikey:h.apikey,base:r.url().replace(/\/rest\/.*/,'')}; });
 await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await p.waitForTimeout(2000);
 const out=await p.evaluate(async H=>{ const hdr={authorization:H.authorization,apikey:H.apikey,'content-type':'application/json'}; const R=[];
  const g=async u=>(await fetch(H.base+'/rest/v1/'+u,{headers:hdr})).json();
  const ac=(await g('academies?select=id'))[0].id, b=(await g('batches?select=id&limit=1'))[0].id, st=await g('students?select=id,name');
  const id=n=>st.find(s=>s.name===n).id; const uuid=()=>crypto.randomUUID();
  const call=async(label,args)=>{ const r=await fetch(H.base+'/rest/v1/rpc/save_observation',{method:'POST',headers:{...hdr,Accept:'application/vnd.pgrst.object+json'},body:JSON.stringify({target_academy:ac,target_observation:uuid(),expected_revision:0,target_batch:b,target_session:null,note_text:'Server-side probe note',desired_status:'recorded',...args})}); R.push(label+': '+r.status+' '+(await r.text()).slice(0,130)); };
  await call('CONTROL valid individual one student',{audience_kind:'student',recipient_ids:[id('Meera Test')]});
  return R.join('\n'); },H); log(out); }
