// in the add-class form (already open with 'New teaching batch name'): create batch q.name and class q.s-q.e today
export default async function({page,L,log,q}){
  { const c=page.getByRole('button',{name:'Create a batch here',exact:true}); if(await c.count()) await c.click(); await page.waitForTimeout(800); }
  await page.getByLabel('New teaching batch name',{exact:true}).fill(q.get('name'));
  await page.getByRole('button',{name:'Create batch and use for class',exact:true}).click(); await page.waitForTimeout(4000);
  await page.getByLabel('Start time (HH:MM, 24 hour)').fill(q.get('s')); await page.getByLabel('End time (HH:MM, 24 hour)').fill(q.get('e'));
  await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(5000);
  log(await L.text(page,1200));
}
