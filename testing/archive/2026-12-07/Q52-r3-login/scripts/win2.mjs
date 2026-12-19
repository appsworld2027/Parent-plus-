export default async function({page,L,log,newCtx}){
  const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const C=await newCtx([390,844]); const p=C.page; const h=L.hdrs(p);
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff2')); await p.getByLabel('Password',{exact:true}).fill(A.staff2.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('button',{name:/^Open Q52/}).first().waitFor({timeout:60000});
  const call=(n,a)=>p.evaluate(async({h,n,a})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:h.k,Authorization:h.a,'content-type':'application/json'},body:JSON.stringify(a)}); const t=await r.text(); return {s:r.status,t}; },{h,n,a});
  const rr=await call('assistant_class_roster',{target_session:'a100f7be-f529-41aa-b24c-7226a9a10140'}); out('roster-today2',rr.s+' '+rr.t.slice(0,120)); const r=JSON.parse(rr.t);
  const marks=(r,m)=>r.students.map(s=>({student_id:s.id,status:m})); const base={target_session:r.id,expected_revision:r.revision,expected_context:r.context};
  out('stale-rev',(await call('assistant_save_attendance',{...base,expected_revision:r.revision+7,marks:marks(r,'present')})).t.slice(0,100));
  out('bad-context',(await call('assistant_save_attendance',{...base,expected_context:'zzz',marks:marks(r,'present')})).t.slice(0,100));
  out('invalid-mark',(await call('assistant_save_attendance',{...base,marks:marks(r,'sleepy')})).t.slice(0,100));
  out('partial',(await call('assistant_save_attendance',{...base,marks:marks(r,'present').slice(1)})).t.slice(0,100));
  out('repeated-student',(await call('assistant_save_attendance',{...base,marks:[...marks(r,'present'),marks(r,'late')[0]]})).t.slice(0,100));
  out('unenrolled',(await call('assistant_save_attendance',{...base,marks:[...marks(r,'present').slice(1),{student_id:'00000000-0000-0000-0000-000000000009',status:'present'}]})).t.slice(0,100));
  out('roster-fields',Object.keys(r).join(',')+' student-fields='+Object.keys(r.students[0]).join(','));
  out('valid-save',(await call('assistant_save_attendance',{...base,marks:marks(r,'present')})).t.slice(0,100));
  out('resave-saved',(await call('assistant_save_attendance',{...base,expected_revision:1,marks:marks(r,'absent')})).t.slice(0,100));
  await C.browser.close();
}
