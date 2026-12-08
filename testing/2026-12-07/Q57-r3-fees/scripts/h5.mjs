export default async function({page,L,log}){
  const p=page; await p.addInitScript(()=>{ window.open=(u)=>{ (window.__opened=window.__opened||[]).push(String(u)); return null; }; });
  await L.shiftClock(p,'2027-01-05T10:00:00+05:30'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(8000); await L.openFees(p);
  await p.getByRole('button',{name:'Overdue · all months',exact:true}).click(); await p.waitForTimeout(2500); log('LIST: '+(await L.lines(p,/Overdue|Test/,3000)).slice(0,8).join(' | '));
  await p.getByRole('button',{name:/Open invoice for Ria Test/}).first().click(); await p.waitForTimeout(2500); await p.evaluate(()=>{window.__opened=[];});
  await p.getByRole('button',{name:'Remind parent on WhatsApp',exact:true}).click(); await p.waitForTimeout(2500); const op=await p.evaluate(()=>window.__opened||[]); log('level3 opened: '+decodeURIComponent(op[0]||'none').replace(/\n/g,' / ').slice(0,420)); await L.shot(p,'fee-reminders-ladder','level3-26days');
}
