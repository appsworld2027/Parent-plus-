export default async function({S,L,log,mk,pw}){
  const {page}=await mk('coach2'); S.coach2.page=page;
  await page.goto(L.BASE,{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('coach2')); await page.getByLabel('Password',{exact:true}).fill(pw);
  const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(pw);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000});
  await page.getByLabel('Your name',{exact:true}).fill('Nikhil Q63 Test'); await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q63 Other Studio');
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await page.getByRole('tab',{name:'Students',exact:true}).waitFor({timeout:45000}); log('coach2 workspace ok');
}
