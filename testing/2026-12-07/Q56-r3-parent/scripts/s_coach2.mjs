export default async function({browser,L,log,pages}){
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); pages.coach2=page; // keep this context as the coach session
  await page.goto(L.BASE,{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('coach2')); await page.getByLabel('Password',{exact:true}).fill(L.PW);
  const c=page.getByLabel(/Confirm password/i); if(await c.count()) await c.fill(L.PW);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:60000});
  await page.getByLabel('Your name',{exact:true}).fill('Q56 Coach Two Test'); await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q56 Studio Two');
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await page.waitForTimeout(8000);
  await L.shot(page,'setup','coach2-after-workspace'); log(await L.text(page,2500)); log(JSON.stringify(await L.buttons(page)));
}
