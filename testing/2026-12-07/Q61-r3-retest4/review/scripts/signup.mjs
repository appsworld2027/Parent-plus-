// role=none. q: role, name, academy. Creates a fictional coach account and academy via the app sign-up.
export default async function({browser,L,log,q}){
  const role=q.get('r'); const ctx=await L.newCtx(browser); const page=await ctx.newPage();
  await page.goto(L.BASE,{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(L.PW);
  const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(L.PW);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:60000});
  await page.getByLabel('Your name',{exact:true}).fill(q.get('name')||'Fictional Coach Test');
  await page.getByLabel('Academy name',{exact:true}).fill(q.get('academy')||'Fictional R3 Q61-review Studio');
  await L.shot(page,'setup-'+role,'01-onboarding');
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await page.waitForTimeout(9000);
  await L.shot(page,'setup-'+role,'02-after'); log(await L.text(page,2500)); log(JSON.stringify(await L.buttons(page)));
  await ctx.close();
}
