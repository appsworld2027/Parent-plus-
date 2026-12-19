export default async function({page,L,log}){
  const d=async(t)=>{ const x=await L.text(page,3500); const i=x.indexOf('Fee plan helper'); log('--- '+t+': '+x.slice(i,i+520).replace(/\n/g,' | ')); };
  await L.openFees(page); await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Monthly',exact:true}).click().catch(()=>{});
  const amt=page.getByLabel('Rupees per month'); await amt.fill('1500'); await page.waitForTimeout(600); await d('monthly 1500'); await L.shot(page,'coach-plus-week-fees-unwell-FP-01','01-monthly-1500');
  log(JSON.stringify(await L.buttons(page)));
  await page.getByRole('button',{name:'Per class',exact:true}).click(); await page.waitForTimeout(800); log(JSON.stringify((await L.buttons(page)).slice(-12)));
  await d('per class open'); await L.shot(page,'coach-plus-week-fees-unwell-FP-02','00-per-class-open');
}
