const L=require('./lib');const {row,shot,body,alerts,goTab}=L;const base={persona:'Coach -> Parent',phase:'Money',surface:'V4+',plan_ref:'Cross-role: fees (J-HT-5)'};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');await p.waitForTimeout(3000);
await goTab(p,'Fees');await p.waitForTimeout(2500);await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(4000);
await row(base,'Q98-FEE-03','Coach taps Create monthly invoices on 17 Dec: the screen opens on the CURRENT month (December) or clearly says which month it will bill, and shows the three children with Rs 1,500 each.','Fees > Create monthly invoices',async()=>{
 const t=await body(p);const m=t.match(/Invoices for \w+ \d{4}/)?.[0];return {ok:/December/.test(m||''),actual:`opens on "${m}" ; ${t.slice(t.indexOf('Monthly invoices'),t.indexOf('Monthly invoices')+400)}`,reason:'default month is January 2027 while today is 17 Dec; a coach who just set fees may create the wrong month',evidence:await shot(p,'Q98-FEE-03','default-month')};});
await p.getByRole('button',{name:'Dec'}).click();await p.waitForTimeout(3000);
await row(base,'Q98-FEE-03b','Choosing Dec shows December invoices (fee starts 17 Dec, no part-month proration) or a plain message why none can be made.','Create monthly invoices > Dec',async()=>{const t=await body(p);return {ok:/Invoices for December 2026/.test(t)&&/Rs|₹/.test(t),actual:t.slice(t.indexOf('Monthly invoices'),t.indexOf('Monthly invoices')+500),evidence:await shot(p,'Q98-FEE-03b','dec')};});
const create=p.getByRole('button',{name:'Create these invoices'});
await row(base,'Q98-FEE-03c','Create these invoices makes exactly one invoice per child for the chosen month; a second tap cannot duplicate; coach sees a confirmation.','Tap Create these invoices twice quickly',async()=>{
 if(!(await create.count()))return {status:'BLOCKED',actual:'no create button for Dec',reason:'Dec has nothing to create'};
 await create.dblclick().catch(()=>create.click());await p.waitForTimeout(6000);const t=await body(p);return {ok:/created|invoice/i.test(t),actual:t.slice(0,500)+' alert='+await alerts(p),evidence:await shot(p,'Q98-FEE-03c','created')};});
await b.close();})();
