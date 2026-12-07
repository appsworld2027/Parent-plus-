export default async function({page,L,log}){
  // void Vihaan
  await L.openInv(page,'Vihaan Test');
  await page.getByLabel('Reason (required)').fill('Duplicate enrolment test'); await page.getByRole('button',{name:'Void invoice',exact:true}).click(); await page.waitForTimeout(1500);
  log((await L.text(page,3000)).replace(/\n/g,' | ').slice(-400)); await L.shot(page,'setup','void-confirm');
  await page.getByRole('button',{name:/Confirm fee save/}).click().catch(()=>log('no confirm')); await page.waitForTimeout(4000);
  log((await L.text(page,900)).replace(/\n/g,' | ').slice(0,500));
}
