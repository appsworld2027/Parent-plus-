export default async function({page,L,log,q}){
  await page.getByLabel('Reason for the correction',{exact:true}).fill('Arrived after the warm-up (fictional correction Q65)'); await L.shot(page,'FIX-0600','04-correction-form-staffc');
  await page.getByRole('button',{name:'Save correction with reason'}).click(); await page.waitForTimeout(5000);
  log((await L.text(page,3500)).split('\n').filter(l=>/saved|Saved|correct|could|refus|Reference|Present:/i.test(l)).slice(0,6).join(' | ')); await L.shot(page,'FIX-0600','05-corrected-staffc');
}
