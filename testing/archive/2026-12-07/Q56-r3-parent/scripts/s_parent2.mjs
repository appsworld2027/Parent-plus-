export default async function({browser,L,log,pages}){
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); pages.parent2=page;
  await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Create an account',exact:true}).click();
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent2')); await page.getByLabel('Password',{exact:true}).fill(L.PW); await page.getByLabel('Confirm password',{exact:true}).fill(L.PW);
  await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:60000});
  await L.shot(page,'setup','parent2-onboarding');
  await page.getByLabel('Your parent name',{exact:true}).fill('Meera Q56 Test'); await page.getByLabel('Family name',{exact:true}).fill('Q56 Second family');
  await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:60000});
  await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.getByLabel('Child name',{exact:true}).fill('Isha Q56 Test');
  await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.getByRole('tab',{name:'Choose child Isha Q56 Test',exact:true}).waitFor({timeout:60000});
  await L.shot(page,'setup','parent2-home'); log(await L.text(page,2500)); log(JSON.stringify(await L.buttons(page)));
}
