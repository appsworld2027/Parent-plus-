export default async function({page,L,log,q}){
  const role=q.get('r'); const a=L.acct()[role];
  await page.goto(L.BASE+(a.app==='parent'?'/parent':''),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(a.pw); await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if(a.app==='coach'){ await page.getByLabel('Your name',{exact:true}).fill(q.get('name')); await page.getByLabel('Academy name',{exact:true}).fill(q.get('academy'));
    await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await L.waitToday(page,60000); }
  else { await page.getByLabel('Your parent name',{exact:true}).fill(q.get('name')); await page.getByLabel('Family name',{exact:true}).fill('Q52 Test family');
    await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.getByLabel('Child name',{exact:true}).fill('Mira Q52 Test');
    await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.getByRole('tab',{name:/Choose child/}).first().waitFor({timeout:60000}); }
  await page.waitForTimeout(1500); log('onboarded '+role); log((await L.text(page,700)).replace(/\n+/g,' | '));
  const btn=await page.locator('button,[role=tab]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,30))); log(btn.join(' / '));
}
