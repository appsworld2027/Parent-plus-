export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const B=await newCtx([390,844]); const p=B.page; 
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff')); await p.getByLabel('Password',{exact:true}).fill(A.staff.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('button',{name:/^Open Q52 Clay Juniors/}).waitFor({timeout:60000});
  await p.getByRole('button',{name:/^Open Q52 Clay Juniors/}).click(); await p.waitForTimeout(3000);
  out('aria',(await p.locator('body').ariaSnapshot()).slice(0,900).replace(/\n/g,' ; '));
  await B.browser.close();
}
