export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const eml=L.emailFor('coach');
  for(const [k,st,body] of [['500',500,'{"msg":"smtp stack boom"}'],['429',429,'{"code":429,"error_code":"over_email_send_rate_limit","msg":"email rate limit exceeded"}'],['503',503,'{"msg":"unavailable"}']]){
    await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(500);
    let seen=[]; await page.route('**/auth/v1/recover**',r=>{ seen.push(r.request().method()+' '+r.request().url().replace(/\?.*/,'')); r.fulfill({status:st,contentType:'application/json',body}); });
    await page.getByLabel('Email address',{exact:true}).fill(eml); await page.getByRole('button',{name:'Send recovery email',exact:true}).click(); await page.waitForTimeout(4000);
    out('rc3-'+k,`routed=${seen.length} ${seen.join(',')} :: `+sw((await L.text(page,500))).slice(0,260)); await L.cshot(page,'rc3-'+k); await page.unroute('**/auth/v1/recover**'); }
}
