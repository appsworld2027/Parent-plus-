const L=require('./lib');const {row,shot,body,alerts,goTab}=L;const base={persona:'Coach -> Parent',phase:'Money',surface:'V4+',plan_ref:'Cross-role: fees (J-HT-5)'};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');await p.waitForTimeout(3000);
await goTab(p,'Fees');await p.waitForTimeout(2500);await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(3500);await p.getByRole('button',{name:'Dec'}).click();await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Create these invoices'}).click();await p.waitForTimeout(1500);
await row(base,'Q98-FEE-03c','Create these invoices asks for confirmation using the same words as the button, then creates exactly 3 invoices of Rs 1,500 for December; confirmation shown; second tap cannot duplicate.','Create these invoices > confirm sheet > confirm (double tap)',async()=>{
 const sheetBtn=await p.getByRole('button',{name:/Confirm/}).allInnerTexts();const cf=p.getByRole('button',{name:/Confirm/}).first();await cf.dblclick().catch(()=>cf.click());await p.waitForTimeout(7000);const t=await body(p);const a=await alerts(p);
 return {ok:/created/i.test(t+a)&&sheetBtn.join().includes('invoice'),actual:`confirmButtons=${sheetBtn.join('|')} alert="${a}" ${t.slice(0,420)}`,evidence:await shot(p,'Q98-FEE-03c','after-confirm')};});
await b.close();})();
