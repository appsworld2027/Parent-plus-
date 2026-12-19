export default async function({page,L,log}){
  const p=page; await L.shiftClock(p,'2026-12-15T10:00:00+05:30');
  const seen=new Set(); p.on('request',r=>{ if(/rest\/v1\//.test(r.url())) seen.add(r.url().replace(/^https:\/\/[^/]+\/rest\/v1\//,'').split('?')[0]); });
  for(const [id,tag,pat] of [['M2-41-SC-029','feedback-fail','**/rest/v1/observations*'],['M2-41-SC-030','recipient-fail','**/rest/v1/observation_recipients*']]){
    await p.route(pat,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
    await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(25000);
    const t=await L.text(p,4000); const i=t.indexOf('Needs you'); log(`${id} ${tag}: `+t.slice(i,i+330).replace(/\n/g,' | ')); log('tables: '+[...seen].filter(x=>/obs|recip/.test(x)).join(',')); await L.shot(p,id,'01-'+tag);
    await p.unroute(pat);
  }
}
