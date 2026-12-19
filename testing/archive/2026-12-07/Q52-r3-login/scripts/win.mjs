export default async function({page,L,log,newCtx}){
  const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const C=await newCtx([390,844]); const p=C.page; const h=L.hdrs(p);
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff2')); await p.getByLabel('Password',{exact:true}).fill(A.staff2.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('button',{name:/^Open Q52/}).first().waitFor({timeout:60000});
  const S={m10:'b8b2ffe7-b03e-471a-96f8-6139681de27c',m3:'c94da24f-1748-4234-b858-f66f266dd23f',p3:'f2fd9772-521b-4c2d-87f7-9e982447623a',p4:'2ab610c1-1510-4d7a-a15b-cc626b78449e'};
  const call=(n,a)=>p.evaluate(async({h,n,a})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:h.k,Authorization:h.a,'content-type':'application/json'},body:JSON.stringify(a)}); const t=await r.text(); return {s:r.status,t}; },{h,n,a});
  const rosters={};
  for(const [k,id] of Object.entries(S)){ const r=await call('assistant_class_roster',{target_session:id}); out('roster-'+k,r.s+' '+r.t.slice(0,90)); if(r.s===200) rosters[k]=JSON.parse(r.t); }
  const marks=(r,m)=>r.students.map(s=>({student_id:s.id,status:m}));
  for(const k of Object.keys(rosters)){ const r=rosters[k]; const x=await call('assistant_save_attendance',{target_session:r.id,expected_revision:r.revision,expected_context:r.context,marks:marks(r,'present')}); out('save-'+k,x.s+' '+x.t.slice(0,100)); }
  const r=rosters.p3||rosters.p4||rosters.m3; if(r){ const base={target_session:r.id,expected_revision:r.revision,expected_context:r.context};
    out('stale-rev',(await call('assistant_save_attendance',{...base,expected_revision:r.revision+7,marks:marks(r,'present')})).t.slice(0,100));
    out('bad-context',(await call('assistant_save_attendance',{...base,expected_context:'zzz',marks:marks(r,'present')})).t.slice(0,100));
    out('invalid-mark',(await call('assistant_save_attendance',{...base,marks:marks(r,'sleepy')})).t.slice(0,100));
    out('partial',(await call('assistant_save_attendance',{...base,marks:marks(r,'present').slice(1)})).t.slice(0,100));
    out('repeated-student',(await call('assistant_save_attendance',{...base,marks:[...marks(r,'present'),marks(r,'late')[0]]})).t.slice(0,100));
    out('unenrolled',(await call('assistant_save_attendance',{...base,marks:[...marks(r,'present').slice(1),{student_id:'00000000-0000-0000-0000-000000000009',status:'present'}]})).t.slice(0,100)); }
  await C.browser.close();
}
