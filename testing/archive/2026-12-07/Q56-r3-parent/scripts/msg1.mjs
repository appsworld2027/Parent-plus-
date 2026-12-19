export default async function({parent:page,L,log,q}){
  const ev=[]; page.on('request',r=>{ if(/\/(rpc|rest)\/v1?/.test(r.url())&&r.method()!=='OPTIONS'&&r.method()!=='GET') ev.push(r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,80)+' '+(r.postData()||'').slice(0,160)); });
  const box=page.getByLabel(/Message/).first(); log('box '+await page.getByLabel(/Message/).count()+' '+JSON.stringify(await page.getByLabel(/Message/).evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')))));
  await box.fill('Q56 parent hello from Ria family.'); await page.getByRole('button',{name:'Send message'}).first().click(); await page.waitForTimeout(3000);
  log(ev.join('\n')); log((await L.lines(page,/Q56 parent hello|saved|could not/i,9000)).slice(0,4).join(' | '));
}
