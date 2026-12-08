export default async function({ctx,page,L,log}){
  const p=page; const fail=(pat)=>p.route(pat,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
  const wk=async()=>{ const t=await L.text(p,6000); const i=t.indexOf('My week'); const j=t.indexOf('Add your own slot',i); return t.slice(i+10,j>0?j:i+500).replace(/\n/g,' | ').slice(0,420); };
  await fail('**/rest/v1/class_sessions*'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(20000);
  log('MYWEEK sessions-fail: '+await wk()); await L.shot(p,'coach-plus-week-fees-unwell-MW-07','01-week-load-failed'); await L.shot(p,'coach-plus-week-fees-unwell-MW-04','01-week-load-failed');
  log('retry buttons: '+JSON.stringify((await L.buttons(p)).filter(x=>/retry|try again/i.test(x))));
  await p.unroute('**/rest/v1/class_sessions*'); const rb=p.getByRole('button',{name:/Retry|Try again/}); if(await rb.count()){ await rb.first().click(); await p.waitForTimeout(8000); log('MYWEEK after retry: '+await wk()); await L.shot(p,'coach-plus-week-fees-unwell-MW-04','02-after-retry'); }
  // unwell open with load failure
  await fail('**/rest/v1/class_sessions*'); await p.getByRole('button',{name:'I cannot teach today'}).click(); await p.waitForTimeout(12000); const t=await L.text(p,5000); const i=t.indexOf('I cannot teach today'); log('UNWELL load-fail: '+t.slice(i,i+300).replace(/\n/g,' | ')); await L.shot(p,'coach-plus-week-fees-unwell-X-049','01-unwell-load-failed'); await p.unroute('**/rest/v1/class_sessions*');
}
