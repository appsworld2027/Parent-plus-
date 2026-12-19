export default async function({page,L,log,newCtx}){
  const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct(); const ids=JSON.parse((await import('node:fs')).readFileSync(L.CRED+'ids.json','utf8'));
  const X=await newCtx([390,844]); const p=X.page; const h=L.hdrs(p); await p.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await p.getByLabel('Password',{exact:true}).fill(A.parent.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(9000);
  const F=(label,method,body,{auth,preflight,anon}={})=>p.evaluate(async({h,method,body,auth,preflight})=>{ const hd={'content-type':'application/json'}; if(h.k) hd.apikey=h.k; if(auth) hd.Authorization=h.a; const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/functions/v1/notify-batch',preflight?{method:'OPTIONS',headers:{'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,apikey,content-type',Origin:location.origin}}:{method,headers:hd,body:body?JSON.stringify(body):undefined}); return r.status+' '+(await r.text()).slice(0,110).replace(/"publicKey":"[^"]*"/,'"publicKey":"<k>"'); },{h,method,body,auth,preflight}).then(v=>out(label,v));
  await F('fn-signedout-send','POST',{action:'send',batch_id:ids.bid,title:'q52',message:'probe'},{auth:false});
  await F('fn-preflight','OPTIONS',null,{preflight:true});
  await F('fn-parent-stranger-send','POST',{action:'send',batch_id:ids.bid,title:'q52',message:'stranger probe'},{auth:true});
  await F('fn-parent-key','POST',{action:'key'},{auth:true});
  await F('fn-parent-malformed','POST',{action:'send'},{auth:true});
  // other coach
  const C=await newCtx([390,844]); const q=C.page; const hh=L.hdrs(q); await q.goto(L.BASE,{waitUntil:'networkidle'}); await q.getByLabel('Email address',{exact:true}).fill(L.emailFor('coach2')); await q.getByLabel('Password',{exact:true}).fill(A.coach2.pw); await q.getByRole('button',{name:'Sign in',exact:true}).click(); await q.waitForTimeout(9000);
  out('fn-other-coach-send',await q.evaluate(async({h,ids})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/functions/v1/notify-batch',{method:'POST',headers:{apikey:h.k,Authorization:h.a,'content-type':'application/json'},body:JSON.stringify({action:'send',batch_id:ids.bid,title:'q52',message:'other coach probe'})}); return r.status+' '+(await r.text()).slice(0,120); },{h:hh,ids}));
  out('holiday-61-direct',await L.rpc(q,hh,'add_academy_holiday',{target_academy:(await q.evaluate(async({h})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/academies?select=id',{headers:{apikey:h.k,Authorization:h.a}}); return (await r.json())[0].id; },{h:hh})),on_in:'2027-03-03',name_in:'N'.repeat(61)}));
  await X.browser.close(); await C.browser.close();
}
