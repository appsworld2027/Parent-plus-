export default async function({parent:page,browser,L,log}){
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.waitForTimeout(6000); await page.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).click({timeout:60000}); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Thank you'}).first().scrollIntoViewIfNeeded(); await L.shot(page,'parent-prd-trace-X-141','01-feedback-card');
  await page.getByRole('tab',{name:'Parent Together',exact:true}).click(); await page.waitForTimeout(2000); await L.shot(page,'parent-prd-trace-X-125','01-together-activities'); await L.shot(page,'parent-prd-trace-X-126','01-together-activities');
  await page.getByRole('button',{name:'Try Paper boat race'}).click(); await page.waitForTimeout(2500); log('TRY: '+(await L.text(page,2500)).replace(/\n+/g,' / ').slice(0,700)); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'parent-prd-trace-X-125','02-try-activity');
}
