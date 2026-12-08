export default async function({ctx,page,L,log}){
  const p=page; 
  let first=true;
  for(const [iso,tz,tag] of [['2026-12-15T23:59:00+05:30','America/Los_Angeles','a-1559ist-LA'],['2026-12-16T00:01:00+05:30','America/Los_Angeles','b-0001ist-LA'],['2026-12-31T23:59:00+05:30','America/Los_Angeles','c-yearend-Auckland'],['2027-01-01T00:01:00+05:30','America/Los_Angeles','d-newyear-LA']]){
    if(first){ await L.shiftClock(p,iso); first=false; } else await p.clock.setFixedTime(new Date(iso));
    await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(7000);
    const t=await L.text(p,2500); const hdr=(t.match(/(Good \w+)\n([^\n]*\d{1,2} \w{3})/)||[])[2]; const cls=(t.match(/Today’s classes\n([^\n]*)/)||[])[1];
    log(`${tag} browser-tz=${tz} header="${hdr}" today-classes-line="${cls}" overdue="${(t.match(/\d+ fees? overdue/)||[''])[0]}"`);
    await L.shot(p,'time-edge','today-'+tag);
    await L.openFees(p); await p.waitForTimeout(4000); const f=await L.text(p,1500); log(`${tag} fees: `+(f.match(/Due ₹[^\n]*/)||[''])[0]); await L.shot(p,'time-edge','fees-'+tag);
    try{ await L.openInv(p,'Aarav Test'); }catch(e){ log(tag+' invoice open failed'); continue; } const d=await L.text(p,2500); log(`${tag} invoice: `+(d.match(/Recorded (Mon|Tue|Wed|Thu|Fri|Sat|Sun)[^\n]*/)||[''])[0]+' | '+(d.match(/Created [^\n]*/)||[''])[0]); await L.shot(p,'time-edge','invoice-'+tag);
  }
}
