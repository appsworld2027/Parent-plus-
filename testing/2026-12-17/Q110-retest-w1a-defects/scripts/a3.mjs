import {load,save,rpc,get,http,rec,short,signin} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera,P=await signin('parenta');const sh=(l,r)=>console.log(l,r.status,short(r.body,160));
const inv=await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:A.student,guardian_email:P.email},A.token);
const fam=crypto.randomUUID(),child=crypto.randomUUID();
sh('fam',await http('/rest/v1/parent_families?on_conflict=owner_id',{body:{id:fam,owner_id:P.uid,parent_name:'QA Parent',name:'QA-Q110-Family',timezone:'Asia/Kolkata'},token:P.token,headers:{Prefer:'return=minimal,resolution=ignore-duplicates'}}));
sh('child',await http('/rest/v1/family_children',{body:{id:child,family_id:fam,name:'QA Q110 Kid',born_on:'2018-05-05',color:'sky'},token:P.token,headers:{Prefer:'return=minimal'}}));
const cc={};const t0=Date.now();for(let i=0;i<40;i++){const x=await rpc('claim_parent_link',{invite_code:crypto.randomBytes(32).toString('hex'),target_child:child},P.token);const k=x.status+' '+short(x.body,90);cc[k]=(cc[k]||0)+1;}
console.log(cc,Date.now()-t0);
const ok=await rpc('claim_parent_link',{invite_code:inv.body,target_child:child},P.token);sh('right code after 40 wrong',ok);
rec('QA-DEF-6326',Object.keys(cc).some(k=>k.startsWith('429'))||ok.status>=400?'FIXED ON THIS BUILD':'STILL FAILS',`40 random wrong 64-hex codes as one parent with a valid own child: ${JSON.stringify(cc)} in ${Date.now()-t0}ms; then the CORRECT code: HTTP ${ok.status} ${short(ok.body,60)} (accepted after 40 failures = no lockout)`,{surface:'claim_parent_link RPC'});
if(ok.status===200){sh('approve',await rpc('review_parent_connection_request',{target_request:ok.body,approve:true},A.token));}
s.parenta={...s.parenta,family:fam,child};
// staff admin
const g=await rpc('grant_staff_role',{target_academy:A.academy,email_in:s.admin.email,role_in:'admin',batches_in:[]},A.token);sh('grantAdmin',g);
save(s);
