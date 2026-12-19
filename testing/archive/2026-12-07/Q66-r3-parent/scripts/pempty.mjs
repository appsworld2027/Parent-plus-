// parent3: new family + child, no coach connected -> child card empty state; then fault get_parent_connection_requests (404 PGRST202, my browser only) -> paused wording
export default async function({browser,L,log,q}){
  const id='core-parent-workspace-X-002'; const r='parent3'; const ctx=await L.newCtx(browser); const page=await ctx.newPage();
  await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await page.getByLabel('Password',{exact:true}).fill(L.PW); await page.getByLabel('Confirm password',{exact:true}).fill(L.PW);
  await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:90000});
  await page.getByLabel('Your parent name',{exact:true}).fill('Anil Test'); await page.getByLabel('Family name',{exact:true}).fill('Q66 Test family parent3');
  await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:90000});
  await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.getByLabel('Child name',{exact:true}).fill('Tara Test'); await page.getByRole('button',{name:'Save child',exact:true}).click();
  await page.getByRole('tab',{name:'Choose child Tara Test',exact:true}).waitFor({timeout:90000}); await page.waitForTimeout(3000);
  const t=await L.text(page,6000); log('EMPTY: '+t.split('\n').filter(l=>/once a coach connects|paused|From coaches|Tara Test|Class attendance|Messages with|Today’s class/.test(l)).join(' | '));
  log('HEADINGS: '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,[role=heading]')].filter(e=>e.offsetParent).map(e=>e.innerText.trim().slice(0,40)))));
  await L.shotFull(page,id,'02-child-card-empty-state-parent3');
  await page.route('**/rpc/get_parent_connection_requests',route=>route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({code:'PGRST202',message:'Could not find the function (fault injected by QA in my browser)',details:null,hint:null})}));
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home/}).first().waitFor({timeout:60000}); await page.waitForTimeout(5000);
  const t2=await L.text(page,6000); log('PAUSED(faulted): '+t2.split('\n').filter(l=>/once a coach connects|paused|Parent connections/.test(l)).join(' | '));
  await L.shotFull(page,id,'03-child-card-paused-faulted-parent3');
  await ctx.close();
}
