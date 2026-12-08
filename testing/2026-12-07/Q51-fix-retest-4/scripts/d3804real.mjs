// QA-DEF-3804 original steps: /parent -> Forgot password? -> existing fictional parent email -> Send recovery email (real call, no routing).
export default async function({page,L,log}){
  const st=[]; page.on('response',r=>{ if(/auth\/v1\/recover/.test(r.url())) st.push(r.status()); });
  await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(800);
  for(const i of [1,2]){
    await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await page.getByRole('button',{name:'Send recovery email',exact:true}).click(); await page.waitForTimeout(4500);
    const t=await L.text(page,3000); log(`3804 real existing parent try ${i}: http=${st.join(',')} M12=${t.includes('If an account exists, a recovery email will arrive.')} support=${t.includes('contact Parent Plus support')} M11=${/could not finish/.test(t)} rate=${/Too many attempts/.test(t)}`);
    await L.shot(page,'QA-DEF-3804',`parent-recovery-real-existing-${i}`);
  }
}
