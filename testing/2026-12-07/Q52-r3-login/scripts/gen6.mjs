export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const pw='quiet harbor lantern maple 52'; A.acad5={pw,app:'coach'}; L.saveAcct(A);
  const X=await newCtx([390,844]); const p=X.page; const h=L.hdrs(p);
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByRole('button',{name:'Create an account',exact:true}).click(); await p.waitForTimeout(500);
  await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('acad5')); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByLabel('Confirm password',{exact:true}).fill(pw);
  await p.getByRole('button',{name:'Create account',exact:true}).click(); await p.getByLabel('Your name',{exact:true}).waitFor({timeout:60000});
  // 429 on create_academy
  await p.route('**/rest/v1/rpc/create_academy**',r=>r.fulfill({status:429,contentType:'application/json',body:'{"message":"rate limit"}'}));
  await p.getByLabel('Your name',{exact:true}).fill('Q52 Owner Test'); await p.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q52 Rate Studio');
  await p.getByRole('button',{name:'Create my workspace',exact:true}).click(); await p.waitForTimeout(3500);
  out('ai-create-429',sw(await L.text(p,500)).slice(0,300)+' | name kept='+await p.getByLabel('Academy name',{exact:true}).inputValue()); await L.cshot(p,'ai-create-429'); await p.unroute('**/rest/v1/rpc/create_academy**');
  // direct DB check: 101 chars through the RPC, signed in, no academy yet
  await p.waitForTimeout(500); const hh=h; 
  const r=await p.evaluate(async({hh})=>{ const x=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/create_academy',{method:'POST',headers:{apikey:hh.k,authorization:hh.a,'content-type':'application/json'},body:JSON.stringify({p_name:'D'.repeat(101),p_owner_name:'Q52 Owner Test'})}); return x.status+' '+(await x.text()).slice(0,200); },{hh:{k:h.apikey||h.k,a:h.authorization||h.a}});
  out('ai-rpc-101',r); out('hdrkeys',Object.keys(h).join(','));
  const r2=await p.evaluate(async({hh})=>{ const x=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/create_academy',{method:'POST',headers:{apikey:hh.k,authorization:hh.a,'content-type':'application/json'},body:JSON.stringify({p_name:'   ',p_owner_name:'Q52 Owner Test'})}); return x.status+' '+(await x.text()).slice(0,200); },{hh:{k:h.apikey||h.k,a:h.authorization||h.a}});
  out('ai-rpc-spaces',r2);
  await X.browser.close();
}
