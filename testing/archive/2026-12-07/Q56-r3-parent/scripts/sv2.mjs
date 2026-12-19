export default async function({parent:page,L,log}){
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'My family setup'}).click(); await page.waitForTimeout(2000); let t=await L.text(page,3500); log('FAMILY SETUP: '+t.replace(/\n+/g,' / ').slice(0,900)); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'PT-survey','family-setup');
  await page.keyboard.press('Escape'); await page.getByRole('button',{name:'Close'}).first().click().catch(()=>{}); await page.waitForTimeout(1000);
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:/Media permissions for/}).click(); await page.waitForTimeout(2500); t=await L.text(page,4500); const a=t.indexOf('Media'); log('MEDIA PERMS: '+t.slice(a,a+900).replace(/\n+/g,' / ')); await L.shot(page,'PT-survey','media-permissions');
}
