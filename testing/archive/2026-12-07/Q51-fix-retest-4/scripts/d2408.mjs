// QA-DEF-2407 / 2408: signed-out visitor submits the same trial request twice (second time after reopening the link).
export default async function({page,L,log}){
  const URL_=L.BASE+'/c/1173551a3af8455e9af59a40311684668ccc2664eba44f4085463f4b74b5f80c';
  const ev=[]; page.on('response',async r=>{ if(/submit_visitor_request/.test(r.url())) ev.push(r.status()+' '+r.url().replace(/^.*rpc\//,'')+' '+(await r.text().catch(()=>'')).slice(0,200)); });
  page.on('request',r=>{ if(/submit_visitor_request/.test(r.url())) ev.push('REQ '+(r.postData()||'').slice(0,300)); });
  for(const i of [1,2]){
    await page.goto(URL_,{waitUntil:'networkidle'}); await page.waitForTimeout(3500);
    await page.getByRole('button',{name:'Ask for a trial in Pinch pots'}).click(); await page.waitForTimeout(1200);
    await page.getByLabel('Child first name').fill('Aarav Test'); await page.getByLabel('Child age').fill('6');
    await page.getByLabel('Your first name').fill('Priya'); await page.getByLabel('Your phone number').fill('+91 90000 00151');
    await page.getByLabel('Note for the coach').fill('Prefers weekends');
    if(i===1) await L.shot(page,'QA-DEF-2407','03-form-filled');
    await page.getByRole('button',{name:'Send request'}).click(); await page.waitForTimeout(5000);
    log(`submit ${i}: `+(await L.text(page,3000)).split('\n').slice(6,14).join(' | '));
    await L.shot(page,'QA-DEF-2408',`0${i}-submit-${i}`);
  }
  log('RPC:\n'+ev.join('\n'));
}
