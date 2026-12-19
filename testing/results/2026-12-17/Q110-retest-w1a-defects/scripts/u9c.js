const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.parentIn(p,'qa-q110-parenta@example.test');await p.getByRole('tab',{name:'Receipts'}).waitFor({timeout:60000});await p.waitForTimeout(2500);
let t=await full(p);const i=t.indexOf('From coaches');const fb=t.slice(i,i+330);
L.R('QA-DEF-6336','STILL FAILS',`partly improved: the card now names the academy and the recipient ("QA-Q110-Academy-ownera · COACH FEEDBACK | QA Q110 Child ownera | note | Reviewed 2026-12-17"), but it still shows no class/session (batch Saturday Sketch Club, class date) and no visibility scope (who else can see it). Card text: ${fb}`,'evidence/Q110-6336--parent-feedback-card.png');
await p.getByRole('tab',{name:'Receipts'}).click();await p.waitForTimeout(2500);t=await full(p);const j=t.indexOf('Receipts');const rtxt=t.slice(j,j+200);console.log('REC',rtxt);const e=await L.shot(p,'Q110-6315','receipts-after-confirm');
L.R('QA-DEF-6315',/No receipts yet/.test(t)?'STILL FAILS':'FIXED ON THIS BUILD',`after the coach confirmed ₹400 cash + ₹600 UPI (invoice fully paid, balance 0), parent Home > From coaches > Receipts shows: ${rtxt}. Source: src/roster/families.ts:70 renders static empty text; nothing reads payments`,e);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(1500);t=await full(p);const k=t.indexOf('Schedule');console.log('SCH',t.slice(k,k+200));
await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,200)));
