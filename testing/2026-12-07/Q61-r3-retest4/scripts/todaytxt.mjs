export default async function({page,L,log,q}){
  await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{}); await page.waitForTimeout(4000);
  const t=await L.text(page,6000); log(t); log(JSON.stringify(await L.buttons(page)));
  log('OWNER-SETUP: startOneClass='+/Start with one class/.test(t)+' setupTeachingBatch='+/Set up your first teaching batch/.test(t)+' createBatchBtn='+/Create batch and scan students/.test(t)+' ownerLabel='+/· Owner/.test(t));
  await L.shotFull(page,q.get('id')||'today','01-today-'+(q.get('tag')||'x'));
}
