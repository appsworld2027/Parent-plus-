export default async function({log,L,newCtx}){
  const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const X=await newCtx([390,844]); const p=X.page; const h=L.hdrs(p);
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('acad5')); await p.getByLabel('Password',{exact:true}).fill(A.acad5.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByLabel('Your name',{exact:true}).waitFor({timeout:60000});
  const call=async(args)=>p.evaluate(async({a,k,args})=>{ const x=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/create_academy',{method:'POST',headers:{apikey:k,authorization:a,'content-type':'application/json'},body:JSON.stringify(args)}); return x.status+' '+(await x.text()).slice(0,160); },{a:h.a,k:h.k,args});
  out('ai-rpc-101',await call({academy_name:'D'.repeat(101),owner_name:'Q52 Owner Test'}));
  out('ai-rpc-spaces',await call({academy_name:'    ',owner_name:'Q52 Owner Test'}));
  out('ai-rpc-blank-owner',await call({academy_name:'Fictional R3 Q52 Rate Studio',owner_name:'   '}));
  await X.browser.close();
}
