export default async function({getPage,L,log}){
  const page=await getPage('coachb');
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:'Create a batch',exact:true}).click();
  await page.getByLabel('Batch name',{exact:true}).fill('Clay Juniors');
  await page.getByLabel('Room or location',{exact:true}).fill('Studio A');
  await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('2500');
  await L.shot(page,'setup','batchform'); log(JSON.stringify(await L.btns(page)));
  await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3000);
  log((await L.text(page,1500)).replace(/\n+/g,' | '));
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(800);
  log(JSON.stringify(await L.btns(page)));
  await L.shot(page,'setup','studentform');
}
