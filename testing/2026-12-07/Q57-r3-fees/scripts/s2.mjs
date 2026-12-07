export default async function({ctx,page,L,log}){
  const p=page; const seen=[]; ctx.on('page',np=>seen.push('popup '+np.url())); await p.addInitScript(()=>{ const o=window.open; window.open=(u,...a)=>{ (window.__opened=window.__opened||[]).push(String(u)); return null; }; });
  await L.shiftClock(p,'2026-12-15T10:00:00+05:30'); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(7000);
  await p.getByText(/fees? overdue/).first().click(); await p.waitForTimeout(3500);
  log('AFTER TAP: '+(await L.text(p,2500)).replace(/\n/g,' | ')); await L.shot(p,'needs-you-fees-overdue-X-010','02-after-tap');
  await L.openFees(p); await p.getByRole('button',{name:'Overdue · all months',exact:true}).click().catch(()=>{}); await p.waitForTimeout(1500);
  log('OVERDUE LIST: '+(await L.text(p,1800)).replace(/\n/g,' | ')); await L.shot(p,'fee-reminders-X-013','01-overdue-list-2');
  for(const [iso,tag] of [['2026-12-15T10:00:00+05:30','l1'],['2026-12-25T10:00:00+05:30','l2'],['2027-01-05T10:00:00+05:30','l3']]){
    await L.shiftClock(p,iso).catch(()=>{}); await p.clock.setFixedTime(new Date(iso)); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(6000);
    await L.openInv(p,'Ria Test');
    const btn=p.getByRole('button',{name:'Remind parent on WhatsApp',exact:true}); log(tag+' remind btn '+await btn.count());
    await p.evaluate(()=>{window.__opened=[];}); await btn.click().catch(e=>log('click fail')); await p.waitForTimeout(2500);
    const op=await p.evaluate(()=>window.__opened); log(tag+' opened: '+decodeURIComponent((op[0]||'none')).slice(0,420)); log(tag+' page note: '+(await L.lines(p,/reminder|follow|WhatsApp|Not /i,3000)).slice(0,5).join(' | '));
    await L.shot(p,'fee-reminders-ladder',tag);
  }
  log(seen.join(';'));
}
