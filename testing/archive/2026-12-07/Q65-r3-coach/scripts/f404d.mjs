export default async function({browser,L,log,q}){
  const id='FIX-404'; const ctx=await L.newCtx(browser); const page=await ctx.newPage(); await L.signInPage(page,'coach'); await page.waitForTimeout(2000);
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2000);
  const s=page.getByRole('button',{name:'Start a new update',exact:true}); if(await s.count()) await s.click().catch(()=>{}); await page.waitForTimeout(800);
  const d=page.getByRole('button',{name:'Discard device observation draft'}); 
  await page.getByLabel('Feedback batch',{exact:true}).selectOption({label:'Q65 Clay A'}); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'One child',exact:true}).click(); await page.waitForTimeout(800); await page.getByRole('button',{name:'Dev Q65 Test',exact:true}).click();
  await page.getByLabel('Observation text',{exact:true}).fill('Dev SIGNOUT-NOTE-Q65-D unsaved at sign-out (fictional).'); await page.waitForTimeout(1500); await L.shot(page,id,'04-typed-before-signout');
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000); await page.getByText('Settings and account',{exact:true}).first().click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Sign out',exact:true}).click(); await page.waitForTimeout(1500); await L.shot(page,id,'05a-signout-warning'); await page.getByRole('button',{name:'Remove drafts and sign out'}).click(); await page.waitForTimeout(5000);
  log('after sign out: '+(await L.text(page,500)).replace(/\n/g,' | ').slice(0,250)); await L.shot(page,id,'05-after-signout');
  await ctx.close();
}
