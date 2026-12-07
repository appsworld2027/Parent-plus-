export default async function({page,L,log}){
  const p=page; const ev=[]; await p.addInitScript(()=>{ window.open=(u)=>{ (window.__opened=window.__opened||[]).push(String(u)); return null; }; });
  await L.shiftClock(p,'2026-12-25T10:00:00+05:30'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(8000);
  p.on('response',async r=>{ if(/rpc\/record_fee_reminder/.test(r.url())) ev.push(r.status()+' '+(await r.text().catch(()=>'')).slice(0,200)); });
  // restore Kiara phone first
  await L.openInv(p,'Ria Test'); const b=p.getByRole('button',{name:'Remind parent on WhatsApp',exact:true}); await b.click(); await p.waitForTimeout(4000); log('record_fee_reminder responses: '+JSON.stringify(ev)); await L.shot(p,'fee-reminders-X-028','01-reminder-sent');
  await b.click(); await p.waitForTimeout(3000); log('second click responses: '+JSON.stringify(ev));
}
