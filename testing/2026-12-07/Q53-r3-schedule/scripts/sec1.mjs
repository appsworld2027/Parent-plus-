export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const pp=S.parent.page; const co=S.coach.page;
 const hdr={}; const grab=r=>{ if(/rest\/v1\//.test(r.url())){ const h=r.headers(); if(h.authorization&&h.apikey){ hdr.auth=h.authorization; hdr.key=h.apikey; hdr.base=r.url().split('/rest/v1/')[0]; } } };
 pp.on('request',grab); await pp.getByRole('button',{name:'Refresh',exact:true}).first().click().catch(()=>{}); await pp.reload({waitUntil:'networkidle'}); await pp.waitForTimeout(2500); pp.off('request',grab);
 if(!hdr.auth) { log('no parent token captured'); return; }
 const call=async(page,name,body,who)=>page.evaluate(async([base,key,auth,name,body])=>{ const h={'Content-Type':'application/json',apikey:key}; if(auth) h.Authorization=auth; const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:h,body:JSON.stringify(body)}); return r.status+' '+(await r.text()).slice(0,110); },[hdr.base,hdr.key,who==='anon'?'':hdr.auth,name,body]);
 const B='59f0cac5-7510-4872-8c26-bf9ab51d1440', A='1b1f2668-05c3-4d97-9aa0-643d342902a5', SES='ac2cd6af-9053-41b1-980b-41a240cd8eb7';
 const T=[['save_venue_note',{target_batch:B,venue_in:'PARENT PROBE',rent_in:'x'}],['post_batch_announcement',{target_batch:B,message:'parent probe'}],['send_batch_announcement',{target_batch:B,message:'parent probe',key_in:crypto.randomUUID()}],['cancel_class',{target_session:SES,reason:'parent probe'}],['add_academy_holiday',{target_academy:A,on_in:'2027-05-05',name_in:'parent probe'}],['set_class_instructor',{target_session:SES,instructor_name:'parent probe'}],['publish_teaching_path',{target_batch:B,new_stages:[{name:'parent probe',when:'',acts:[],signs:[]}]}]];
 for(const who of ['parent','anon']) for(const [n,b] of T) log(`${who} ${n}: `+await call(pp,n,b,who));
 // injection into venue note as owner (oversize refused, text inert)
 const co_hdr={}; const g2=r=>{ if(/rest\/v1\//.test(r.url())){ const h=r.headers(); if(h.authorization&&h.apikey){ co_hdr.auth=h.authorization; } } }; co.on('request',g2); await co.getByRole('button',{name:'Refresh roster'}).click().catch(()=>{}); await co.reload({waitUntil:'networkidle'}); await co.waitForTimeout(2500); co.off('request',g2);
 log('coach token captured: '+!!co_hdr.auth);
 if(co_hdr.auth){ hdr.auth=co_hdr.auth;
  for(const [lbl,v] of [['script','<script>alert(1)</script>'],['sql',"x' OR 1=1 --"],['5000','z'.repeat(5000)]]) log('owner venue '+lbl+': '+await call(co,'save_venue_note',{target_batch:B,venue_in:v,rent_in:''},'coach'));
  log('owner venue back to fictional: '+await call(co,'save_venue_note',{target_batch:B,venue_in:'Community hall (fictional)',rent_in:''},'coach')); }
}
