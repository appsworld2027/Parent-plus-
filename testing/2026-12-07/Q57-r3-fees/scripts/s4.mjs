export default async function({page,L,log}){
  const p=page; await L.shiftClock(p,'2026-12-15T10:00:00+05:30');
  const cases=[['M2-41-SC-028','fees-fail','**/rest/v1/fee_invoice*'],['M2-41-SC-029','feedback-fail','**/rest/v1/observation*'],['M2-41-SC-031-both','both-fail',null],['M2-41-SC-032','roster-fail','**/rest/v1/student*']];
  const seenUrls=new Set(); p.on('request',r=>{ if(/rest\/v1\//.test(r.url())) seenUrls.add(r.url().replace(/^https:\/\/[^/]+\/rest\/v1\//,'').split('?')[0]); });
  await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(8000); log('tables read on Today: '+[...seenUrls].join(','));
  const base=(await L.text(p,3500)); const ni=base.indexOf('Needs you'); log('BASE needs: '+base.slice(ni,ni+200).replace(/\n/g,' | ')); await L.shot(p,'M2-41-SC-037','01-needs-you-2-overdue');
  for(const [id,tag,pat] of cases){
    const pats=pat?[pat]:['**/rest/v1/fee_invoice*','**/rest/v1/observation*'];
    for(const q of pats) await p.route(q,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
    await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(9000);
    const t=await L.text(p,4000); const i=t.indexOf('Needs you'); log(`${id} ${tag}: `+t.slice(i,i+330).replace(/\n/g,' | ')); await L.shot(p,id,'01-'+tag);
    for(const q of pats) await p.unroute(q);
  }
}
