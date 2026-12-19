export default async function({page,L,log}){
  const p=page; await L.openInv(p,'Ria Test'); await p.getByRole('button',{name:'Record manual payment',exact:true}).click(); await p.waitForTimeout(1000); await p.getByLabel('Amount received (₹)').fill('1400'); await p.getByRole('button',{name:/Review manual/}).click(); await p.waitForTimeout(1000); await p.getByRole('button',{name:/Confirm fee save/}).click(); await p.waitForTimeout(4500);
  log('Ria paid: '+(await L.lines(p,/Paid|Balance/,2000)).slice(0,2).join(' | '));
  // boundary amounts on the Aarav-like path: receipts of 1 rupee and very large via record fee? use Kiara receipt small
  await L.shiftClock(p,'2026-12-15T10:00:00+05:30'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(9000);
  let t=await L.text(p,4000); const i=t.indexOf('Needs you'); log('Dec15 needs: '+t.slice(i,i+170).replace(/\n/g,' | ')); await L.shot(p,'M2-41-SC-037','02-one-fee-overdue'); await L.shot(p,'fee-reminders-X-013','01-one-item');
  await p.route('**/rest/v1/fee_invoice_balances*',async r=>{ await new Promise(x=>setTimeout(x,15000)); r.continue(); }); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(9000); t=await L.text(p,4000); const j=t.indexOf('Needs you'); log('LOADING state: '+t.slice(j,j+200).replace(/\n/g,' | ')); await L.shot(p,'M2-41-SC-036','01-loading-checking'); await p.unroute('**/rest/v1/fee_invoice_balances*');
}
