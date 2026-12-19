export default async function({S,L,log,mk,pw}){
  const {page}=await mk('coach'); S.coach.page=page;
  await page.goto(L.BASE,{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(1000);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('coach'));
  await page.getByLabel('Password',{exact:true}).fill(pw);
  const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(pw);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000});
  await page.getByLabel('Your name',{exact:true}).fill('Meera Q53R Test');
  await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q53-review Studio');
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click();
  await page.getByRole('tab',{name:'Students',exact:true}).waitFor({timeout:45000});
  log('workspace ok'); log(await L.text(page,1500)); log(JSON.stringify(await L.buttons(page)));
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Batches',exact:true}).click();
  await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(1000);
  log(JSON.stringify(await page.locator('input,textarea,select,button,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)+(e.value?'='+e.value:'')))));
  await L.shot(page,'setup','batch-form');
}
