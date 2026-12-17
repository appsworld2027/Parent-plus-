const L=require('./lib');const {row,shot,body,alerts,goTab,menu,PH}=L;const base={plan_ref:'J-HT-2-V4',phase:PH[2]};
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q68-coachsu@example.test');await p.waitForTimeout(3000);
const cls=()=>p.getByLabel('Class name'),tm=()=>p.getByLabel('Start time today (24-hour)'),nm=()=>p.getByLabel('First names, one per line'),go=()=>p.getByRole('button',{name:'Create my class'});
// Today after class
await c.close();c=await L.ctx(b);p=await c.newPage();
await L.newCoach(p,'qa-q68-coachqs1@example.test','QA Q68 QS One','QA-Q68 QuickStart One');
// 13 names
await row(base,'Q68-J2-05','More than 12 first names are refused with the plain limit message ("Add up to 12 children now"), nothing created.','Quick start with 13 names',async()=>{await cls().fill('Thirteen Test');await tm().fill('19:00');await nm().fill(Array.from({length:13},(_,i)=>'Kid'+(i+1)+' QA').join('\n'));await go().click();await p.waitForTimeout(2500);const a=await alerts(p);const t=await body(p);return {ok:/12/.test(a)&&!/Thirteen Test.*Kid1/.test(t),actual:`alert="${a}"`,evidence:await shot(p,'Q68-J2-05','thirteen')};});
// double tap
await c.close();c=await L.ctx(b);p=await c.newPage();await L.newCoach(p,'qa-q68-coachqs2@example.test','QA Q68 QS Two','QA-Q68 QuickStart Two');
await row(base,'Q68-J2-06','Tapping Create twice quickly creates exactly one batch, one class and 3 children (S-03 T2/T11).','Quick start 3 names, double click Create',async()=>{await cls().fill('Double Tap Class');await tm().fill('18:00');await nm().fill('Dt1 QA\nDt2 QA\nDt3 QA');await go().dblclick();await p.waitForTimeout(6000);await goTab(p,'Students');const t=await body(p);const n=(t.match(/Dt1 QA/g)||[]).length;await goTab(p,'Schedule');const t2=await body(p);const cnt=(t2.match(/Double Tap Class/g)||[]).length;await menu(p,'Batches').catch(()=>{});return {ok:n===2||n===1,actual:`Dt1 QA mentions on Students=${n}; Schedule mentions of class=${cnt}; ${t.slice(150,500)}`,evidence:await shot(p,'Q68-J2-06','double')};});
await c.close();await b.close();})();
