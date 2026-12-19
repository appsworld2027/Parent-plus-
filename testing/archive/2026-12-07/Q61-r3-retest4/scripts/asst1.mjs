export default async function({browser,L,log}){
  const id='coach-w4-business-SC-012'; const ctx=await L.newCtx(browser); const page=await ctx.newPage();
  await page.goto(L.BASE+'/',{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('asst')); await page.getByLabel('Password',{exact:true}).fill(L.PW); await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.waitForTimeout(15000); const t=await L.text(page,3000); log('ASSISTANT SCREEN: '+t.replace(/\n/g,' | ').slice(0,900)); log(JSON.stringify((await L.buttons(page)).slice(0,25))); await L.shot(page,id,'01-assistant-view');
  // API denial attempts with the assistant's own session (my own academy ids); expect refusal
  const r=await page.evaluate(async()=>{ const k=Object.keys(localStorage).find(x=>/auth-token$/.test(x)); const tok=JSON.parse(localStorage.getItem(k)); const base=location.origin; return {k:!!k, access:tok&&tok.access_token?'present':'none', url:Object.keys(localStorage).join(',').slice(0,100)}; });
  log('session keys: '+JSON.stringify(r)); await ctx.close();
}
