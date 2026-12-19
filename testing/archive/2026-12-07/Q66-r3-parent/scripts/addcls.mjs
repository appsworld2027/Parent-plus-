// coach: Schedule > Add a class for batch q.batch, today (or q.date), q.s-q.e
export default async function({page,L,log,q}){
  { const b=page.getByRole('button',{name:'Back to classes',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Add a class',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByLabel('Class batch',{exact:true}).selectOption({label:q.get('batch')});
  if(q.get('date')) await page.getByLabel('Start date (YYYY-MM-DD)').fill(q.get('date'));
  await page.getByLabel('Start time (HH:MM, 24 hour)').fill(q.get('s')); await page.getByLabel('End time (HH:MM, 24 hour)').fill(q.get('e'));
  await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(5000);
  log((await L.text(page,800)).split('\n').filter(l=>/saved|could|overlap|clash/i.test(l)).join(' | '));
}
