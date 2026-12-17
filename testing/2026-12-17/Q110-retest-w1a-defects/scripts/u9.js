const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.parentIn(p,'qa-q110-parenta@example.test');await p.getByRole('tab',{name:'Receipts'}).waitFor({timeout:50000}).catch(()=>console.log('no tab in 50s'));await p.waitForTimeout(1500);
let t=await full(p);const i=t.indexOf('From coaches');console.log('HOME',t.slice(i,i+700));await L.shot(p,'Q110-6336','parent-feedback-card');
const fb=t.slice(i,i+700);
const hasCoach=/QA-Q110-Academy|Coach|coach name/i.test(fb.replace(/Your coach is connected|From coaches|Reviewed updates/g,''));
L.R('QA-DEF-6336',/Saturday Sketch Club/.test(fb)&&/QA-Q110-Academy-ownera|from your coach .+/i.test(fb)?'FIXED ON THIS BUILD':'STILL FAILS',`coach published feedback for the child; parent Home > From coaches card text: ${fb.slice(0,500)}`,'evidence/Q110-6336--parent-feedback-card.png');
const rt=p.getByRole('tab',{name:'Receipts'});if(await rt.count()){await rt.click();await p.waitForTimeout(2000);t=await full(p);const j=t.indexOf('Receipts');console.log('REC',t.slice(j,j+250));const e=await L.shot(p,'Q110-6315','receipts-after-confirm');
 L.R('QA-DEF-6315',/No receipts yet/.test(t)?'STILL FAILS':'FIXED ON THIS BUILD',`after the coach confirmed ₹400 cash + ₹600 UPI (invoice fully paid), parent From coaches > Receipts shows: ${t.slice(j,j+200)}`,e);}
await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,200)));
