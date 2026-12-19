// in the add-class form (already open with 'New teaching batch name'): create batch q.name and class q.s-q.e today
export default async function({page,L,log,q}){
  await page.getByLabel('New teaching batch name',{exact:true}).fill(q.get('name'));
  await page.getByRole('button',{name:'Create batch and use for class',exact:true}).click(); await page.waitForTimeout(4000);
  await page.getByLabel('Start time (HH:MM, 24 hour)').fill(q.get('s')); await page.getByLabel('End time (HH:MM, 24 hour)').fill(q.get('e'));
  await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(5000);
  log(await L.text(page,1200));
}
