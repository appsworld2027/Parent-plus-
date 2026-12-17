import {login,rpc,raw,get} from './lib.mjs';
import fs from 'fs';import crypto from 'crypto';
const uuid=()=>crypto.randomUUID();
const show=(l,r)=>console.log(l,r.status,JSON.stringify(r.body).slice(0,300));
const out={acadA:'f2789d29-40c5-4876-9764-18c7391a8923',batchA:'72eeeee3-2732-426b-bab1-3029f30a36c5',acadB:'c0a64b1d-5964-4ba9-af2c-79c94a29eb48',batchB:'791f8803-a2af-40a7-9015-f471e23a03a8'};
const oa=await login('ownerA'), ob=await login('ownerB');
for(const [k,s,cs] of [['A',oa,['A1','A2']],['B',ob,['B1']]]){
 for(const c of cs){const sid=uuid();out['stu'+c]=sid;
  const r=await rpc('save_student_profile',{target_academy:out['acad'+k],target_student:sid,student_name:'QA Child '+c,age_years:8,guardian_name:'QA Guardian '+c,guardian_email:'',guardian_phone:'',batch_ids:[out['batch'+k]],student_level:'unassessed'},s.token);show('stu'+c,r);}
}
fs.writeFileSync(new URL('./state.json',import.meta.url),JSON.stringify(out,null,1));
