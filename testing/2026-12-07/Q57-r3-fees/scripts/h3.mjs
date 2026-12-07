export default async function({page,L,log}){
  const p=page; const ev=[]; p.on('response',async r=>{ if(/rest\/v1\//.test(r.url())&&r.status()>=400) ev.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+\/rest\/v1\//,'').slice(0,80)+' '+(await r.text().catch(()=>'')).slice(0,150)); });
  for(const d of ['2026-12-15','2026-12-11']){ await L.shiftClock(p,d+'T10:00:00+05:30'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(8000);
    try{ await L.openInv(p,'Ria Test'); }catch(e){ log(d+' open fail'); continue; } await p.waitForTimeout(2000); log(d+': '+(await L.text(p,900)).replace(/\n/g,' | ').slice(0,400)); await L.shot(p,'dbg-h3',d); log(JSON.stringify(ev)); ev.length=0; }
}
