import {login,rpc,raw,get} from './lib.mjs';
import fs from 'fs';import crypto from 'crypto';
const uuid=()=>crypto.randomUUID();
const show=(l,r)=>console.log(l,r.status,JSON.stringify(r.body).slice(0,400));
const st=JSON.parse(fs.readFileSync(new URL('./state.json',import.meta.url)));
const oa=await login('ownerA'), pa=await login('parentA'), pb=await login('parentB');
for(const [k,p,stu] of [['A',pa,st.stuA1],['B',pb,st.stuA2]]){
  const fr=await get('parent_families?select=id',p.token);const fam=fr.body[0].id, ch=uuid();
  
  show('child'+k,await raw('/rest/v1/family_children',{method:'POST',token:p.token,body:{id:ch,family_id:fam,name:'QA Kid '+k,color:'sun'}}));
  const inv=await rpc('issue_parent_link_invite',{target_academy:st.acadA,target_student:stu,guardian_email:'qa-q78-parent'+k.toLowerCase()+'@example.test'},oa.token);show('invite'+k,inv);
  const code=typeof inv.body==='string'?inv.body:(inv.body?.invite_code||inv.body?.code||Object.values(inv.body||{})[0]);
  st['fam'+k]=fam;st['kid'+k]=ch;st['code'+k]=code;
  show('preview'+k,await rpc('preview_parent_link',{invite_code:code},p.token));
  show('claim'+k,await rpc('claim_parent_link',{invite_code:code,target_child:ch},p.token));
}
show('reqs',await rpc('get_coach_parent_requests',{target_academy:st.acadA},oa.token));
fs.writeFileSync(new URL('./state.json',import.meta.url),JSON.stringify(st,null,1));
