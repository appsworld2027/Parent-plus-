// signed-out: create parent account q.r, parent name q.who, family, first child q.child
export default async function({browser,L,log,q}){
  const r=q.get('r'); const ctx=await L.newCtx(browser,{size:(q.get('size')||'390x844').split('x').map(Number)}); const page=await ctx.newPage();
  await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await page.getByLabel('Password',{exact:true}).fill(L.PW); await page.getByLabel('Confirm password',{exact:true}).fill(L.PW);
  await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:90000});
  await page.getByLabel('Your parent name',{exact:true}).fill(q.get('who')); await page.getByLabel('Family name',{exact:true}).fill('Q66 Test family '+r);
  await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.waitForTimeout(6000);
  log(JSON.stringify(await L.buttons(page)).slice(0,600));
  if(q.get('child')){ const b=page.getByRole('button',{name:'Add my first child',exact:true}); if(await b.count()){ await b.click(); await page.getByLabel('Child name',{exact:true}).fill(q.get('child')); await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.waitForTimeout(5000);} }
  log((await L.text(page,1500)).split('\n').slice(0,14).join(' | ')); await ctx.close();
}
