export default async function({page,L,log,q}){
  const id='FIX-404'; await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2000);
  const s=page.getByRole('button',{name:'Start a new update',exact:true}); if(await s.count()) await s.click().catch(()=>{}); await page.waitForTimeout(800);
  await page.getByLabel('Feedback batch',{exact:true}).selectOption({label:'Q65 Clay A'}); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'One child',exact:true}).click(); await page.waitForTimeout(1200);
  log('buttons after One child: '+JSON.stringify((await L.buttons(page)).slice(0,30)));
}
