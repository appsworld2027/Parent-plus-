export default async function({parent:page,L,log,q}){
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home/}).first().waitFor({timeout:30000}); await page.waitForTimeout(3500);
  const ev=[]; page.on('request',r=>{ if(/\/rpc\//.test(r.url())&&r.method()==='POST') ev.push(r.url().split('/rpc/')[1]+' '+(r.postData()||'').slice(0,150)); });
  const st=async()=>JSON.stringify(await page.locator('button').evaluateAll(es=>es.filter(e=>/Thank you|Helpful|We will try this/.test(e.innerText||e.getAttribute('aria-label')||'')).map(e=>[(e.getAttribute('aria-label')||e.innerText).trim(),e.getAttribute('aria-pressed'),e.getAttribute('aria-checked'),e.getAttribute('role')])));
  log('initial '+await st());
  const b=page.getByRole('button',{name:/Thank you/}).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(2500); log('after thanks '+await st()); await L.shot(page,'parent-reactions-X-021','01-thanks');
  await page.getByRole('button',{name:/Helpful/}).first().click(); await page.waitForTimeout(2500); log('after helpful '+await st()); await L.shot(page,'parent-reactions-X-021','02-helpful');
  await page.getByRole('button',{name:/Helpful/}).first().click(); await page.waitForTimeout(2500); log('after helpful again '+await st()); await L.shot(page,'parent-reactions-X-021','03-undo');
  log(ev.join('\n')); log((await L.lines(page,/Let your coach|saved|could not|sent|reaction/i,8000)).slice(0,5).join(' | '));
}
