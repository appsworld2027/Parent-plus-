// coach(owner): Menu > Staff and roles > add q.email as q.role (Admin|Coach) with batch q.batch
export default async function({page,L,log,q}){
  await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Staff and roles',{exact:true}).first().click();
  await page.getByLabel('Staff email',{exact:true}).waitFor({timeout:60000});
  await page.getByLabel('Staff email',{exact:true}).fill(q.get('email'));
  await page.getByRole('radio',{name:'Role '+q.get('rl')}).click();
  if(q.get('rl')==='Coach') await page.getByRole('checkbox',{name:'Batch '+q.get('batch')}).first().click();
  await page.getByRole('button',{name:'Add person',exact:true}).click(); await page.waitForTimeout(8000);
  await L.shot(page,'setup-staff','03-granted-'+q.get('rl')); const t=await L.text(page,3000); log(t.split('\n').filter(l=>/Added|Removed|could|@|role|Coach|Admin/i.test(l)).join(' | '));
}
