export default async function({browser,L,log}){
  const ctx=await browser.newContext({viewport:{width:390,height:844}}); const page=await ctx.newPage(); const pw=globalThis.__pw;
  await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill('qa-q48-guardian-ria@example.test'); await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:45000});
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Connect a coach',exact:true}).click(); await page.waitForTimeout(1500);
  log('SHOT '+await L.shot(page,'dbg','par0')); log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('[role],select,button')].filter(e=>e.offsetParent&&/Ria/.test(e.getAttribute('aria-label')||e.innerText)).map(e=>e.tagName+':'+e.getAttribute('role')+':'+(e.getAttribute('aria-label')||e.innerText).slice(0,40)))));
  await page.locator('select').first().selectOption({label:'Ria Sen'});
  await page.getByLabel('Coach invitation code',{exact:true}).fill(globalThis.__inv);
  log('SHOT '+await L.shot(page,'dbg','par')); await page.getByRole('button',{name:'Review coach invitation'}).click({timeout:8000}); await page.waitForTimeout(4000);
  log('---REVIEW'); log(await L.text(page,2500));
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,textarea,button,[role=checkbox]')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).trim().slice(0,60)))));
  await page.getByRole('checkbox',{name:'This is the right coach and child'}).click().catch(()=>page.getByText('This is the right coach and child').click());
  await page.getByRole('button',{name:'Request coach approval'}).click(); await page.waitForTimeout(4000);
  log('---REQUESTED'); log((await L.text(page,2500)).split('\n').filter(l=>/request|approval|pending|sent|connect/i.test(l)).join(' | '));
}
