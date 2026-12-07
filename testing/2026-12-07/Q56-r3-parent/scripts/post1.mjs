export default async function({coach:page,L,log,q}){
  const text=q.get('t')||'Ria Q56 Test rolled a smooth coil today and stayed focused.';
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByLabel('Feedback batch').selectOption({label:'Q56 Clay Juniors'}).catch(async()=>{ await page.getByLabel('Feedback batch').selectOption({index:1}); });
  await page.waitForTimeout(1000);
  await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(800);
  log(JSON.stringify(await L.buttons(page)));
  await L.shot(page,'setup','post-onechild'); log((await L.text(page,2500)).slice(0,1800));
}
