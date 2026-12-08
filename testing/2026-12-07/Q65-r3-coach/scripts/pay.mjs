export default async function({page,L,log,q}){
  await L.openInv(page,q.get('who')); await page.getByRole('button',{name:'Record manual payment',exact:true}).click(); await page.waitForTimeout(1000); await page.getByLabel('Amount received (₹)').fill(q.get('amt')); await page.getByRole('button',{name:/Review manual/}).click(); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:/Confirm fee save/}).click(); await page.waitForTimeout(6000); log((await L.text(page,2500)).replace(/\n/g,' | ').slice(0,700)); await L.shot(page,'FIX-5805','20-owner-paid-'+q.get('who').split(' ')[0]);
}
