import crypto from 'node:crypto';
import {load,save,rpc,http,get,short,T,P,denied,signin} from './lib.mjs';
const s=load();const A=s.ownerA,CS=s.coachStaff;
const g=await rpc('grant_staff_role',{target_academy:A.academy,email_in:CS.email,role_in:'coach',batches_in:[A.batch]},A.token);console.log('regrant',g.status);const CS2=await signin('coachStaff');CS.token=CS2.token;const staff=(await rpc('list_staff',{target_academy:A.academy},A.token)).body;const row=staff.find(x=>x.role==='coach');
const old=CS.token;
const probe=async t=>({role:(await rpc('staff_role',{target_academy:A.academy},t)),mine:await rpc('my_staff_academy',{},t),bl:await rpc('staff_batch_list',{target_academy:A.academy},t),stu:await get('students?select=id,name&academy_id=eq.'+A.academy,t),bat:await get('batches?select=id,name&academy_id=eq.'+A.academy,t),enr:await get('enrolments?select=id&academy_id=eq.'+A.academy,t)});
const b=await probe(old);
await T('Q80-ADV17-01','ADV-17','coach staff (before removal, control)','Staff access REST','Before removal the coach staff sees assigned batch data (control proves access existed)','staff_role/my_staff_academy/staff_batch_list/batches as coachStaff',async()=>P(b.role.body==='coach'&&b.bl.status===200&&JSON.stringify(b.bl.body).includes(A.batch)&&b.stu.body.length>=1,`role ${short(b.role.body)} staff_batch_list ${b.bl.status} ${short(b.bl.body,80)} students ${b.stu.body.length}`,'control failed'));
const rv=await rpc('revoke_staff_role',{target_id:row.id},A.token);
await T('Q80-ADV17-02','ADV-17','owner','Staff removal','Owner removes coach staff: success','rpc revoke_staff_role',async()=>P(rv.status<300,'status '+rv.status+' '+short(rv.body,80),'removal failed'));
const a=await probe(old);
await T('Q80-ADV17-03','ADV-17','removed coach staff (replayed JWT)','Staff access REST','Immediately after removal the old JWT returns no role and no batch, student or enrolment rows','replay pre-removal access token against staff_role, my_staff_academy, staff_batch_list, students, batches, enrolments',async()=>{
 const ok=(a.role.body===null||a.role.body==='')&&denied(a.bl)&&a.stu.body.length===0&&a.bat.body.length===0&&a.enr.body.length===0&&(a.mine.body==null||a.mine.body.length===0||denied(a.mine));
 return P(ok,`role ${short(a.role.body)} mine ${short(a.mine.body,60)} bl ${a.bl.status} stu ${a.stu.body.length} bat ${a.bat.body.length} enr ${a.enr.body.length}`,'removed staff still reads data','S1');});
await T('Q80-ADV17-04','ADV-17','removed coach staff (replayed JWT)','Write RPC','Removed staff cannot write attendance, add a class session or add a trial request','rpc save_class_session, log_trial_request, post_batch_announcement with old JWT',async()=>{
 const rs=[await rpc('save_class_session',{target_academy:A.academy,target_session:crypto.randomUUID(),target_batch:A.batch,begins_at:new Date(Date.now()+86400e3).toISOString(),finishes_at:new Date(Date.now()+90000e3).toISOString(),class_room:'X',class_status:'scheduled'},old),await rpc('log_trial_request',{target_batch:A.batch,name_in:'Rem Staff',phone_in:'9000000099',note_in:'x'},old),await rpc('post_batch_announcement',{target_academy:A.academy,target_batch:A.batch,message_text:'hello'},old)];
 return P(rs.every(r=>r.status>=400),rs.map(r=>r.status).join(','),'removed staff write accepted','S1');});
// fresh sign-in also gets nothing
const fresh=await signin('coachStaff');const f=await probe(fresh.token);
await T('Q80-ADV17-05','ADV-17','removed coach staff (fresh sign-in)','Staff access REST','A fresh sign-in after removal also sees nothing of the academy','sign in again, same probes',async()=>P(f.bat.body.length===0&&f.stu.body.length===0&&denied(f.bl),`bat ${f.bat.body.length} stu ${f.stu.body.length} bl ${f.bl.status}`,'access survives removal','S1'));
const au=await get('academy_staff?select=id,revoked_at&academy_id=eq.'+A.academy,A.token);
await T('Q80-ADV17-06','ADV-17','owner (audit read-back)','Audit','Revoked row keeps revoked_at (audit trail), is no longer active','read academy_staff as owner',async()=>{const r=au.body.find(x=>x.id===row.id);return P(!!r?.revoked_at,short(au.body,200),'no revoked_at / row vanished');});
const ls=await rpc('list_staff',{target_academy:A.academy},A.token);
await T('Q80-ADV17-07','ADV-17','owner','Staff list','Removed coach no longer listed; admin still listed','list_staff as owner',async()=>P(!ls.body.some(x=>x.id===row.id)&&ls.body.some(x=>x.role==='admin'),short(ls.body.map(x=>x.role)),'list wrong'));
