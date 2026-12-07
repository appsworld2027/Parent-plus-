// role=none. Creates the account only (stops at the onboarding screen). q.r role, q.parent=1 for parent app
export default async function({browser,L,log,q}){
  const role=q.get('r'); const ctx=await L.newCtx(browser); const page=await ctx.newPage();
  await page.goto(L.BASE+(q.get('parent')?'/parent':'/'),{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(L.PW);
  const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(L.PW);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.getByLabel('Your name',{exact:true}).or(page.getByLabel('Your parent name',{exact:true})).waitFor({timeout:90000}).catch(()=>{}); await L.shot(page,'setup-'+role,'01-after-signup'); log(role+': '+(await L.text(page,500)).replace(/\n/g,' | '));
  await ctx.close();
}
