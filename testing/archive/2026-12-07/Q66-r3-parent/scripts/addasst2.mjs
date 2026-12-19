export default async function({page,L,log,q}){
  await page.getByLabel('Assistant email',{exact:true}).fill('qa-r3-q61-asst@example.test'); await page.getByRole('checkbox',{name:'Batch Clay Juniors'}).nth(1).click();
  const d=page.getByLabel('Access days',{exact:true}); if(await d.count()){ await d.fill('30').catch(()=>{}); }
  await page.getByRole('button',{name:'Add assistant',exact:true}).click(); await page.waitForTimeout(8000);
  log((await L.text(page,6000)).split('\n').filter(l=>/asst|Added|assistant|could/i.test(l)).slice(0,8).join(' | '));
}
