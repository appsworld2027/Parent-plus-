export default async function({page,L,log}){
  const p=page; await p.addInitScript(()=>{ window.open=(u)=>{ (window.__opened=window.__opened||[]).push(String(u)); return null; }; });
  const lab=()=>p.evaluate(()=>{ const a=document.activeElement; return a?((a.getAttribute('aria-label')||a.innerText||a.tagName)+'').trim().slice(0,60):'none'; });
  let first=true;
  for(const [iso,tag] of [['2026-12-15T10:00:00+05:30','level1-5days'],['2027-01-05T10:00:00+05:30','level3-26days']]){
    if(first){ await L.shiftClock(p,iso); first=false; } else await p.clock.setFixedTime(new Date(iso));
    await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(8000); await L.openInv(p,'Ria Test'); await p.waitForTimeout(1500);
    await p.evaluate(()=>{ document.activeElement&&document.activeElement.blur(); window.scrollTo(0,0); window.__opened=[]; });
    let found=-1; for(let i=0;i<30;i++){ await p.keyboard.press('Tab'); if(/^Remind parent/.test(await lab())){ found=i+1; break; } }
    log(tag+' keyboard tabs to Remind: '+found+' (label now: '+await lab()+')'); if(found>0) await p.keyboard.press('Enter'); else await p.getByRole('button',{name:'Remind parent on WhatsApp',exact:true}).click();
    await p.waitForTimeout(2500); const op=await p.evaluate(()=>window.__opened||[]); log(tag+' opened: '+decodeURIComponent(op[0]||'none').replace(/\n/g,' / ').slice(0,330)); await L.shot(p,'fee-reminders-ladder',tag);
    if(tag.startsWith('level1')) await L.shot(p,'fee-reminders-X-019','01-keyboard-remind');
  }
}
