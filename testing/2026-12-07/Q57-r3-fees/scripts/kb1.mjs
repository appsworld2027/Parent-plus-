export default async function({page,L,log}){
  const p=page; await p.addInitScript(()=>{ window.open=(u)=>{ (window.__opened=window.__opened||[]).push(String(u)); return null; }; });
  const lab=()=>p.evaluate(()=>{ const a=document.activeElement; return a?((a.getAttribute('aria-label')||a.innerText||a.tagName)+'').trim().slice(0,60):'none'; });
  const tabTo=async(re,max=60)=>{ for(let i=0;i<max;i++){ await p.keyboard.press('Tab'); if(re.test(await lab())) return i+1; } return -1; };
  // (a) receipt via keyboard
  await L.openInv(p,'Aarav Test'); await p.evaluate(()=>{ document.activeElement&&document.activeElement.blur(); window.scrollTo(0,0); });
  let n=await tabTo(/^(View|Hide) receipt/); log('(a) tabs to View/Hide receipt: '+n+' label='+await lab()); if(/View receipt/.test(await lab())) { await p.keyboard.press('Enter'); await p.waitForTimeout(1200); }
  n=await tabTo(/^Share receipt/,8); log('(a) tabs to Share receipt: '+n+' '+await lab()); await p.keyboard.press('Enter'); await p.waitForTimeout(1500); log('(a) after share: '+(await L.lines(p,/Sharing|share/i,4000)).slice(0,3).join(' | ')); await L.shot(p,'fee-receipts-X-015','02-keyboard-share');
  // (d) fee plan by keyboard
  await L.openFees(p); await p.evaluate(()=>{ document.activeElement&&document.activeElement.blur(); window.scrollTo(0,0); }); n=await tabTo(/^Fee plan$/); log('(d) tabs to Fee plan: '+n); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
  n=await tabTo(/^Rupees per month/,40); log('(d) tabs to amount: '+n+' '+await lab()); await p.keyboard.type('1500'); await p.waitForTimeout(600); log('(d) '+(await L.lines(p,/First child/,4000)).join(' | ')); await L.shot(p,'coach-plus-week-fees-unwell-X-043','01-keyboard-fee-proposal');
  // (b)/(c) overdue under shifted clock
  await L.shiftClock(p,'2026-12-15T10:00:00+05:30'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(9000); await p.evaluate(()=>{ document.activeElement&&document.activeElement.blur(); });
  n=await tabTo(/fees? overdue/,80); log('(b) tabs to overdue item: '+n+' '+await lab()); const f=await p.evaluate(()=>{ const a=document.activeElement; const cs=getComputedStyle(a); return cs.outlineStyle+'/'+cs.outlineWidth; }); log('(b) focus style '+f); await L.shot(p,'needs-you-fees-overdue-X-013','01-focus-on-overdue'); await p.keyboard.press('Enter'); await p.waitForTimeout(3500); log('(b) after Enter: '+(await L.text(p,600)).replace(/\n/g,' | ').slice(0,160)); await L.shot(p,'needs-you-fees-overdue-X-013','02-after-enter');
  await L.openInv(p,'Ria Test'); await p.evaluate(()=>{ document.activeElement&&document.activeElement.blur(); window.scrollTo(0,0); window.__opened=[]; }); n=await tabTo(/^Remind parent on WhatsApp/,40); log('(c) tabs to Remind: '+n); await p.keyboard.press('Enter'); await p.waitForTimeout(2500); log('(c) opened: '+JSON.stringify((await p.evaluate(()=>window.__opened||[])).map(x=>x.split('?')[0]))); await L.shot(p,'fee-reminders-X-019','01-keyboard-remind');
}
