export default async function({page,L,log}){
  const d=async(t)=>{ log('--- '+t); log((await L.text(page,3500)).replace(/\n/g,' | ')); log(JSON.stringify(await L.buttons(page))); };
  await L.openFees(page); await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3500); await d('fee plan'); await L.shot(page,'setup','feeplan');
  await L.openFees(page); await page.getByRole('button',{name:'Reconciliation',exact:true}).click(); await page.waitForTimeout(3000); await d('recon'); await L.shot(page,'setup','recon');
}
