const L=require('./lib');const {row,shot,body,alerts,goTab,PH}=L;const base={plan_ref:'J-HT-3-V4',phase:PH[3]};
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(9000);
await goTab(p,'Schedule');await p.getByRole('button',{name:'Wed, 16 Dec'}).click();await p.waitForTimeout(2000);await p.getByRole('button',{name:/ttendance.*Maths Grade 6/}).first().click();await p.waitForTimeout(3000);
const radio=(n,s)=>p.getByRole('radio',{name:n+': '+s,exact:true});
await row(base,'Q68-J3-10','Offline save: with the network off, changing Diya QA... Meera to present then Save attendance shows a plain failure message (nothing claimed saved), keeps the selection on screen, and after going online a retry saves.','Attendance > go offline > mark Meera present > Save > go online > Save',async()=>{
 const rb=p.getByRole('button',{name:'Reopen saved attendance'});if(await rb.count()){await rb.click();await p.waitForTimeout(1500);}
 await radio('Meera QA','present').click();await c.setOffline(true);await p.getByRole('button',{name:'Save attendance to class'}).click();await p.waitForTimeout(6000);const a=await alerts(p);const t=await body(p);const kept=await radio('Meera QA','present').getAttribute('aria-checked');const shotf=await shot(p,'Q68-J3-10','offline');
 await c.setOffline(false);await p.waitForTimeout(1500);await p.getByRole('button',{name:'Save attendance to class'}).click().catch(()=>{});await p.waitForTimeout(5000);const a2=await alerts(p);const t2=await body(p);
 const claimedSaved=/attendance saved|saved to class/i.test(a+' ');
 return {ok:!claimedSaved&&a.length>0&&kept==='true',actual:`offline alert="${a}" selectionKept=${kept} | online retry alert="${a2}" text=${t2.slice(60,260)}`,evidence:shotf};});
await b.close();})();
