export default async function({ctx,page,L,log}){
  const p=page; const wk=async()=>{ const t=await L.text(p,6000); const i=t.indexOf('My week'); const j=t.indexOf('Add your own slot',i); return t.slice(i+10,j>0?j:i+500).replace(/\n/g,' | ').slice(0,360); };
  for(const [tag,rx] of [['own-slots(coach_private_lessons)',/coach_private_lessons/],['week-sessions(class_sessions with gte)',/rest\/v1\/class_sessions\?select=id%2Cbatch_id%2Cstarts_at%2Cends_at%2Croom%2Cstatus%2Cattendance_revision/]]){
    await p.route(rx,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
    await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(14000);
    log(tag+': '+await wk()); log(' retry btns: '+JSON.stringify((await L.buttons(p)).filter(x=>/retry|try again/i.test(x)))); await L.shot(p,'coach-plus-week-fees-unwell-MW-04','03-'+tag.slice(0,9)); if(tag.startsWith('week')) await L.shot(p,'coach-plus-week-fees-unwell-MW-07','02-week-sessions-failed');
    await p.unroute(rx);
  }
}
