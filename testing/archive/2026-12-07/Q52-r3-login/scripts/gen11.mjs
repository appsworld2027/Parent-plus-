export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const X=await newCtx([390,844]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('acad2')); await p.getByLabel('Password',{exact:true}).fill(A.acad2.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(p,60000);
  await L.cshot(p,'empty-today'); out('today',sw(await L.text(p,700)).slice(0,300));
  for(const [m,k] of [['Settings and account','empty-holidays'],['Support and safety','empty-support'],['Staff and roles','empty-staff']]){ await L.menu(p,m); await p.waitForTimeout(2500); const t=sw(await L.text(p,900)); out(k,t.slice(0,420)); await L.cshot(p,k); }
  await X.browser.close();
}
