import fs from 'node:fs';
export default async function({browser,L,log}){
  const id='core-parent-identity-X-001'; const inv=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q61-review/invite-kiara.json','utf8'));
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); const errs=[]; page.on('console',m=>{ if(m.type()==='error') errs.push(m.text().slice(0,140)); }); page.on('pageerror',e=>errs.push('pageerror '+String(e).slice(0,140)));
  const t0=Date.now(); await page.goto(L.BASE+'/parent#invite='+inv.code,{waitUntil:'networkidle'}); await page.waitForTimeout(1500);
  log('link opens in '+(Date.now()-t0)+' ms; hash="'+await page.evaluate(()=>location.hash)+'"; sign-in shown='+await page.getByRole('button',{name:'Sign in',exact:true}).isVisible()); await L.shot(page,id,'01-parent-link-opens-sign-in');
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await page.getByLabel('Password',{exact:true}).fill(L.PW); await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByLabel('Coach invitation code',{exact:true}).waitFor({timeout:90000}); await page.waitForTimeout(2500);
  log('signed in as parent (Ria connected): Connect opened with code filled='+((await page.getByLabel('Coach invitation code',{exact:true}).inputValue())===inv.code)+' ; child options='+JSON.stringify(await page.getByLabel('Child receiving this feedback',{exact:true}).locator('option').allInnerTexts())); await L.shot(page,id,'02-parent-connect-prefilled');
  log('console errors: '+JSON.stringify(errs)); await ctx.close();
}
