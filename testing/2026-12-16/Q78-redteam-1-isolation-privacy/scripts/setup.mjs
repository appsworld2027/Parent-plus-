import {login,rpc,raw,get} from './lib.mjs';
import fs from 'fs';
import crypto from 'crypto';
const uuid=()=>crypto.randomUUID();
const out={};
const show=(l,r)=>console.log(l,r.status,JSON.stringify(r.body).slice(0,300));
const oa=await login('ownerA'), ob=await login('ownerB'), pa=await login('parentA'), pb=await login('parentB');
for(const [k,s] of [['A',oa],['B',ob]]){
  let r=await rpc('create_academy',{academy_name:'QA Q78 Academy '+k,owner_name:'QA Q78 Owner '+k},s.token); show('create_academy'+k,r);
  const acad=await get('academies?select=id,name',s.token); show('acad'+k,acad);
  out['acad'+k]=acad.body[0]?.id;
  const bid=uuid(); r=await raw('/rest/v1/batches',{method:'POST',token:s.token,headers:{Prefer:'return=representation'},body:{id:bid,academy_id:out['acad'+k],name:'QA Batch '+k,room:'Hall',monthly_fee_paise:50000}}); show('batch'+k,r); out['batch'+k]=bid;
  for(const c of (k==='A'?['A1','A2']:['B1'])){
    const sid=uuid(); r=await raw('/rest/v1/students',{method:'POST',token:s.token,headers:{Prefer:'return=representation'},body:{id:sid,academy_id:out['acad'+k],name:'QA Child '+c}}); show('student'+c,r); out['stu'+c]=sid;
  }
  const ids=(k==='A'?[out.stuA1,out.stuA2]:[out.stuB1]);
  r=await rpc('add_batch_students',{target_academy:out['acad'+k],target_batch:bid,student_ids:ids},s.token); show('addstu'+k,r);
}
fs.writeFileSync(new URL('./state.json',import.meta.url),JSON.stringify(out,null,1));
