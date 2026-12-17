import * as H from './hl.mjs';import {load,rpc,get,short,signin} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rec=H.rec;const C=load().coach;
const base={plan_ref:'J-PA-5 money / notifications',phase:'Money and notifications'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');if((await H.ready(p)).ok)break;await sleep(15000);}await sleep(6000);
// notifications
let t0=await H.body(p);w.rpc.length=0;await p.getByRole('button',{name:'Turn on notifications'}).scrollIntoViewIfNeeded();await p.getByRole('button',{name:'Turn on notifications'}).click();await sleep(3000);let t=await H.body(p);const i=t.indexOf('Get alerts');
rec({...base,persona:'Parent',row_id:'Q97-NOT-01',expected_before_run:'Tapping Turn on notifications on a browser that cannot or may not receive push gives a visible plain result (enabled, blocked, or not available here and why) and never a silent no-op.',steps:'tap Turn on notifications (headless Chromium, permission not granted)',actual:`card=${t.slice(i,i+330)} rpc=${w.rpc.join(';')}`,status:(t.slice(i,i+330)===t0.slice(t0.indexOf('Get alerts'),t0.indexOf('Get alerts')+330))?'FAIL':'PASS',severity_guess:'S3',evidence:await H.shot(p,'Q97-NOT-01','notify')});
// pay by upi
await p.getByRole('button',{name:/Pay ₹600 by UPI/}).scrollIntoViewIfNeeded();await p.getByRole('button',{name:/Pay ₹600 by UPI/}).click();await sleep(3000);t=await H.body(p);const j=t.indexOf('Fees');
console.log('UPI:',t.slice(j,j+900));
await H.shot(p,'Q97-MON-01','upi-screen');
rec({...base,persona:'Parent',row_id:'Q97-MON-01',expected_before_run:'Pay by UPI shows the payee name, the exact amount due (balance after the part payment Rs 400 on a Rs 1,000 fee = Rs 600), the UPI id, and clear next steps (pay in your UPI app, then tap I have paid). Nothing is charged by the app.',steps:'Fees > Pay Rs 600 by UPI',actual:t.slice(j,j+700),status:(/600/.test(t.slice(j,j+900))&&/QA Q97 Academy|qa\.q97@testbank/.test(t))?'PASS':'FAIL',evidence:'evidence/Q97-MON-01--upi-screen.png'});
// I have paid double tap
const paid=p.getByRole('button',{name:'I have paid'});w.rpc.length=0;
if(await paid.count()){await Promise.all([paid.click({noWaitAfter:true}),paid.click({noWaitAfter:true,force:true}).catch(()=>{}),paid.click({noWaitAfter:true,force:true}).catch(()=>{})]);await sleep(4000);t=await H.body(p);const claims=w.rpc.filter(x=>/claim_fee_paid/.test(x));
 const j2=t.indexOf('Fees');console.log('AFTER PAID:',t.slice(j2,j2+600));
 const inv=await rpc('list_parent_fee_invoices',{},(await signin('parentA')).token);
 rec({...base,persona:'Parent',row_id:'Q97-MON-02',expected_before_run:'Triple-tapping I have paid records one claim; the screen says the payment is waiting for the coach to confirm and does not show the invoice as paid.',steps:'I have paid x3 rapid',actual:`claimCalls=${claims.join(';')} fees=${t.slice(j2,j2+330)} invoices=${short(inv.body,260)}`,status:(claims.filter(x=>/ 20\d/.test(x)).length<=1&&/waiting|confirm|sent|told/i.test(t.slice(j2,j2+600)))?'PASS':'FAIL',severity_guess:'S3',evidence:await H.shot(p,'Q97-MON-02','paid-claimed')});
}else rec({...base,persona:'Parent',row_id:'Q97-MON-02',expected_before_run:'I have paid is offered after opening UPI',steps:'-',actual:'button not found',status:'BLOCKED',reason_if_not_pass:'button absent: '+t.slice(j,j+200),evidence:'evidence/Q97-MON-01--upi-screen.png'});
// coach sees claim
const cl=await rpc('fee_reconciliation',{target_academy:C.academy},C.token);console.log('coach recon',cl.status,short(cl.body,300));
console.log(w.errs,w.bad);await b.close();
