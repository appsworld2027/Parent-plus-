const L=require('./lib');const {row,shot,body,alerts,goTab}=L;const base={persona:'Coach -> Parent',phase:'Money',surface:'V4+',plan_ref:'Cross-role: fees (J-HT-5 + parent fees)'};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');await p.waitForTimeout(3000);
await goTab(p,'Fees');await p.waitForTimeout(2500);await p.getByRole('button',{name:'Fee plan'}).click();await p.waitForTimeout(3500);
await row(base,'Q98-FEE-01','Coach saves UPI details (fictional qa-q98@upi, name QA Q98 Tutor) with a plain confirmation; a bad UPI value is refused in plain words first.','Fee plan > UPI invalid then valid > Save payment details',async()=>{
 await p.getByLabel('UPI id').fill('not a upi');await p.getByLabel('Name families see').fill('QA Q98 Tutor');await p.getByRole('button',{name:'Save payment details'}).click();await p.waitForTimeout(3000);const a1=await alerts(p);const t1=(await body(p)).match(/(Enter a valid|valid UPI)[^|]*/)?.[0]||'';
 await p.getByLabel('UPI id').fill('qa-q98@upi');await p.getByRole('button',{name:'Save payment details'}).click();await p.waitForTimeout(4000);const t=await body(p);const a2=await alerts(p);
 return {ok:(a1+t1).length>0&&/saved/i.test(a2+t.slice(0,600)),actual:`invalid: alert="${a1}" text="${t1}" | valid: alert="${a2}"`,evidence:await shot(p,'Q98-FEE-01','upi')};});
await row(base,'Q98-FEE-02','Coach sets Maths batch fee 1500 per month from 2026-12-01; Current fee reads Rs 1,500 a month; no error.','Fee plan > Maths batch > fee 1500 > start 2026-12-01 > Save new fee',async()=>{
 await p.getByRole('button',{name:'Maths batch'}).click().catch(()=>{});await p.waitForTimeout(800);await p.getByLabel('New monthly fee in rupees').fill('1500');await p.getByLabel('Starts on (YYYY-MM-DD)').fill('2026-12-01');await p.getByRole('button',{name:'Save new fee'}).click();await p.waitForTimeout(5000);const t=await body(p);
 return {ok:/1,?500/.test(t.slice(t.indexOf('Fee plan versions'),t.indexOf('Fee plan versions')+400)),actual:t.slice(t.indexOf('Fee plan versions'),t.indexOf('Fee plan versions')+350)+' alert='+await alerts(p),evidence:await shot(p,'Q98-FEE-02','fee')};});
await p.getByRole('button',{name:'Back to fees'}).click();await p.waitForTimeout(2500);
await row(base,'Q98-FEE-03','Create monthly invoices for December: invoices appear for all 3 children at Rs 1,500 each (total Rs 4,500); coach gets a confirmation; pressing the button twice does not duplicate invoices.','Fees > Dec > Create monthly invoices (twice)',async()=>{
 await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(5000);let t=await body(p);const a=await alerts(p);const t1=t;
 const b2=p.getByRole('button',{name:'Create monthly invoices'});if(await b2.count()){await b2.click();await p.waitForTimeout(5000);}t=await body(p);const a2=await alerts(p);
 const n1=(t1.match(/₹1,500/g)||[]).length,n2=(t.match(/₹1,500/g)||[]).length;
 return {ok:/4,500/.test(t)&&n2<=n1+1,actual:`afterFirst alert="${a}" count1500=${n1}; afterSecond alert="${a2}" count1500=${n2}; ${t.slice(t.indexOf('Fees'),t.indexOf('Fees')+500)}`,evidence:await shot(p,'Q98-FEE-03','invoices')};});
console.log('ok');await b.close();})();
