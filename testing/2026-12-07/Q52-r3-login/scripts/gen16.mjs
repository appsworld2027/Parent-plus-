export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const X=await newCtx([390,844]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('acad5')); await p.getByLabel('Password',{exact:true}).fill(A.acad5.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByLabel('Your name',{exact:true}).waitFor({timeout:60000});
  await p.route('**/rest/v1/rpc/create_academy**',r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
  await p.getByLabel('Your name',{exact:true}).fill('Q52 Owner Test'); await p.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q52 Ended Studio'); await p.getByRole('button',{name:'Create my workspace',exact:true}).click(); await p.waitForTimeout(4000);
  out('ai-session-ended-submit',sw(await L.text(p,600)).slice(0,330)+' | kept='+await p.getByLabel('Academy name',{exact:true}).inputValue()); await L.cshot(p,'ai-ended'); await X.browser.close();
}
