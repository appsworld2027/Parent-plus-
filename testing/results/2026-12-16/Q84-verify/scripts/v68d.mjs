import {H,goTab,signin} from './hc.mjs';
import {load,rpc,get,signin as rs,uuid,short} from './lib.mjs';
const br=await H.launch();let c=await H.ctx(br);let p=await c.newPage();const w=H.watch(p);
await p.goto(H.BASE+'/');await p.waitForTimeout(2500);let t=await H.body(p);
console.log('J1-01',/Sign up as a Coach/.test(t)&&/Forgot password/.test(t)&&/Create an account/.test(t),w.errs.length);await H.shot(p,'V68-J1-01','signin');
await p.getByRole('button',{name:'Create an account'}).click();await p.getByRole('textbox',{name:'Email address'}).fill('not-an-email');await p.getByLabel('Password',{exact:true}).fill(H.PW);await p.getByLabel('Confirm password',{exact:true}).fill(H.PW);w.auth.length=0;await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(2000);
console.log('J1-05 alert=',await H.alerts(p),'auth',w.auth);await H.shot(p,'V68-J1-05','badmail');
await c.close();
// J4-02 wrong-guardian: new invite for a different email; parentB tries it
const co=await rs('coach');const C=load().coach;const pB=await rs('parentB');
const inv=await rpc('issue_parent_link_invite',{target_academy:C.academy,target_student:C.kids.a2,guardian_email:'qa-q84-someoneelse@example.test'},C.token);
const kidB=(await get('family_children?select=id,name',pB.token)).body[0].id;
const cl=await rpc('claim_parent_link',{invite_code:inv.body,target_child:kidB},pB.token);console.log('J4-02 claim by wrong parent',cl.status,short(cl.body,120));
const pv=await rpc('preview_parent_link',{invite_code:inv.body},pB.token);console.log('preview',pv.status,short(pv.body,120));
// J5-05 manual payment validation by RPC boundary
const b1=C.invo.b1;
for(const [amt,d] of [[0,'2026-12-17'],[100000000000,'2026-12-17'],[-100,'2026-12-17'],[50000,'2026-13-45']]){const r=await rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:b1,payment_request:uuid(),payment_amount:amt,payment_date:d,payment_method:'cash',payment_reference:'x'},C.token);console.log('J5-05 rpc',amt,d,r.status,short(r.body,80));}
await br.close();
