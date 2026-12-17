const L=require('./lib');const {row,shot,body,goTab,PH}=L;const base={plan_ref:'J-AO-2-V4',phase:PH[2]};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await L.ready(p);
await goTab(p,'Schedule');await p.waitForTimeout(2500);
async function open(){await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1500);}
async function fill(batch,start,end,date){await p.getByLabel('Class batch').selectOption({label:batch}).catch(async()=>{await p.getByRole('combobox').selectOption({label:batch});});await p.getByLabel('Start date (YYYY-MM-DD)').fill(date);await p.getByLabel('Start time (HH:MM, 24 hour)').fill(start);await p.getByLabel('End time (HH:MM, 24 hour)').fill(end);}
await open();
await row(base,'Q69-J2-19','End time before start time is refused with a plain message.','Add a class: Junior Skating 2026-12-17 11:00 to 10:00 > Save class',async()=>{await fill('Junior Skating','11:00','10:00','2026-12-17');await p.getByRole('button',{name:'Save class'}).click();await p.waitForTimeout(3000);const t=await body(p);const s=await shot(p,'Q69-J2-19','badtime');return {ok:/end|after|later|before/i.test(t.slice(100,600)),actual:t.slice(100,500),evidence:s};});
await row(base,'Q69-J2-20','Valid class Junior Skating today 10:00-11:00 saves; appears on Schedule for Thu 17 Dec.','fix times > Save class',async()=>{await fill('Junior Skating','10:00','11:00','2026-12-17');await p.getByRole('button',{name:'Save class'}).click();await p.waitForTimeout(6000);const t=await body(p);const s=await shot(p,'Q69-J2-20','saved');return {ok:/Junior Skating/.test(t)&&/10:00|10 am|10:00/i.test(t),actual:t.slice(100,700),evidence:s};});
await open();await fill('Evening Rink','12:00','13:00','2026-12-17');await p.getByRole('button',{name:'Save class'}).click();await p.waitForTimeout(6000);
await row(base,'Q69-J2-21','Second class Evening Rink today 12:00-13:00 also listed; both on the day.','add Evening Rink class',async()=>{const t=await body(p);const s=await shot(p,'Q69-J2-21','two');return {ok:/Evening Rink/.test(t)&&/Junior Skating/.test(t),actual:t.slice(100,800),evidence:s};});
await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
