export default async function({page,L,log,q}){
  const id='FIX-0600-0610'; const who=q.get('who'); const ev=[]; page.on('response',async r=>{ if(/rpc\/(send|post)_batch_announcement|rpc\/.*remind/.test(r.url())) ev.push(r.status()+' '+r.url().replace(/^.*rpc\//,'')+' '+((await r.text().catch(()=>''))||'').slice(0,160)); });
  { const b=page.getByRole('button',{name:/^Back to/}); if(await b.count()){ await b.first().click(); await page.waitForTimeout(1200);} }
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Remind families about '+q.get('b')+' at '+q.get('t')}).click(); await page.waitForTimeout(2500);
  log('after click: '+(await L.text(page,3000)).replace(/\n/g,' | ').slice(0,900)); log(JSON.stringify((await L.buttons(page)).slice(0,30))); await L.shot(page,id,'10-remind-'+who);
}
