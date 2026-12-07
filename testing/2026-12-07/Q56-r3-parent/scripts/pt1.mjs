export default async function({parent:page,browser,L,log}){
  // signed-out welcome / sign-up in a fresh context (no sign-in)
  const ctx=await L.newCtx(browser); const p=await ctx.newPage(); await p.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await L.shot(p,'parent-prd-trace-X-001','01-welcome'); log('WELCOME: '+(await L.text(p,1500)).replace(/\n+/g,' / '));
  await p.getByRole('button',{name:'Create an account',exact:true}).click(); await p.waitForTimeout(1000); await L.shot(p,'parent-prd-trace-X-001','02-create-account'); log('CREATE: '+(await L.text(p,1800)).replace(/\n+/g,' / ')); log(JSON.stringify(await L.buttons(p)));
  await L.shot(p,'parent-prd-trace-X-002','01-create-account-no-phone'); await ctx.close();
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Thank you'}).first().scrollIntoViewIfNeeded(); await L.shot(page,'parent-prd-trace-X-141','01-feedback-card');
  await page.getByRole('tab',{name:'Parent Together',exact:true}).click(); await page.waitForTimeout(2000); await L.shot(page,'parent-prd-trace-X-125','01-together-activities'); await L.shot(page,'parent-prd-trace-X-126','01-together-activities');
  await page.getByRole('button',{name:'Try Paper boat race'}).click(); await page.waitForTimeout(2500); log('TRY: '+(await L.text(page,2500)).replace(/\n+/g,' / ').slice(0,700)); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'parent-prd-trace-X-125','02-try-activity');
}
