import crypto from 'node:crypto';
export default async function({browser,L,log}){
  const ctx=await browser.newContext({viewport:{width:390,height:844}}); const page=await ctx.newPage();
  globalThis.__pw=globalThis.__pw||crypto.randomBytes(18).toString('base64'); const pw=globalThis.__pw;
  await page.goto(L.BASE+'/parent/signup',{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill('qa-q48-guardian-ria@example.test');
  await page.getByLabel('Password',{exact:true}).fill(pw); await page.getByLabel('Confirm password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:/Create account/i}).first().click();
  await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:45000});
  await page.getByLabel('Your parent name',{exact:true}).fill('Fictional Guardian Q48'); await page.getByLabel('Family name',{exact:true}).fill('Fictional Q48 Family');
  await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.waitForTimeout(4000);
  {const a=page.getByRole('button',{name:'Add my first child',exact:true}); if(await a.count()){await a.click(); await page.getByLabel('Child name',{exact:true}).fill('Ria Sen');
  await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.waitForTimeout(4000);}}
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Connect a coach',exact:true}).click(); await page.waitForTimeout(1500);
  log(await L.text(page,1500));
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,textarea,button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).trim().slice(0,50)))));
  await page.getByText('Ria Sen',{exact:true}).last().click().catch(()=>{});
  await page.getByLabel('Coach invitation code',{exact:true}).fill(globalThis.__inv);
  await page.getByRole('button',{name:'Review coach invitation'}).click(); await page.waitForTimeout(4000);
  log('---REVIEW'); log(await L.text(page,2500));
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,textarea,button,[role=checkbox]')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).trim().slice(0,60)))));
}
