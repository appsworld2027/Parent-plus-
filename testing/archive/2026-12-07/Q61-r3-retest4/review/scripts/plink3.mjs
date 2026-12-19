// QA-PC-011 malformed links: stripped, nothing opens. q.r parent account
export default async function({browser,L,log,q}){
  const id='QA-PC-011'; const r=q.get('r'); const bad=['zz-not-a-code','0123456789abcdef','ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCD'];
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); let first=true;
  for(const b of bad){
    await page.goto(L.BASE+'/parent#invite='+b,{waitUntil:'networkidle'}); await page.waitForTimeout(1000);
    log('malformed "'+b.slice(0,12)+'…": hash after load="'+await page.evaluate(()=>location.hash)+'" stored='+await page.evaluate(()=>!!sessionStorage.getItem('parentplus.invite-link.v1')));
    if(first){ first=false; await L.shot(page,id,'08-malformed-link-signin-screen'); await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await page.getByLabel('Password',{exact:true}).fill(L.PW); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.getByRole('tab',{name:/Home|Explore/}).first().waitFor({timeout:90000}); await page.waitForTimeout(4000);
      log('after sign-in: connect sheet open='+(await page.getByLabel('Coach invitation code',{exact:true}).count()>0)+' notice filled='+/filled in/.test(await L.text(page,3000))); await L.shot(page,id,'09-malformed-link-after-signin'); }
  }
  await ctx.close();
}
