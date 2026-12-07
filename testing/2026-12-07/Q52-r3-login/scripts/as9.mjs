export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const A=L.acct(); const X=await newCtx([390,844]); const a=X.page;
  await a.goto(L.BASE,{waitUntil:'networkidle'}); await a.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff2')); await a.getByLabel('Password',{exact:true}).fill(A.staff2.pw); await a.getByRole('button',{name:'Sign in',exact:true}).click(); await a.getByText(/You can mark attendance for/).waitFor({timeout:60000}); await a.waitForTimeout(1500);
  await a.getByRole('button',{name:/Open Q52 Clay Juniors/}).first().click(); await a.waitForTimeout(3000); log('as-reopen2: '+sw(await L.text(a,700)).slice(0,300)); await L.cshot(a,'as-reopen'); await X.browser.close();
}
