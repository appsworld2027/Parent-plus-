export default async function({coach:page,L,log,q}){
  const text=q.get('t')||'Ria Q56 Test rolled a smooth coil today and stayed focused.';
  await page.getByText('Ria Q56 Test',{exact:true}).first().click(); await page.waitForTimeout(500);
  await page.getByLabel('Observation text').fill(text);
  await page.getByRole('button',{name:'Focus',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(4000);
  log((await L.text(page,6000)).split('Workspace history')[1]||''); log(JSON.stringify((await L.buttons(page)).filter(b=>/review|share|publish|approve/i.test(b)))); await L.shot(page,'setup','post-saved');
}
