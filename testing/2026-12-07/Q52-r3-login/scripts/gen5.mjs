export default async function({log,L,newCtx}){
  const A=L.acct(); const sw=s=>s.replace(/\n+/g,' | ');
  for(const r of ['su15','su72','suuni']){ const X=await newCtx([390,844]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await p.getByLabel('Password',{exact:true}).fill(A[r].pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(12000); const t=sw(await L.text(p,400)); log(`si5-${r}: signedin=${/Owner|Set up your workspace|Create my|Today/.test(t)} :: ${t.slice(0,170)}`); await L.cshot(p,'si5-'+r); await X.browser.close(); }
}
