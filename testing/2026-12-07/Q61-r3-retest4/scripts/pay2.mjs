export default async function({page,L,log,q}){
  const id='core-fees-X-042'; await page.unrouteAll({behavior:'ignoreErrors'});
  await page.getByRole('button',{name:'Record manual payment',exact:true}).click(); await page.waitForTimeout(1500); log(JSON.stringify(await L.buttons(page)));
  const posts=[]; page.on('request',r=>{ if(/record_manual_fee_payment|collect_student_fee/.test(r.url())&&r.method()==='POST') posts.push(r.url().replace(/^.*rpc\//,'')); });
  await page.getByLabel(/Amount/i).first().fill('500').catch(e=>log('amount err '+e.message.slice(0,80)));
  log((await L.text(page,3000)).split('\n').slice(0,30).join(' | '));
}
