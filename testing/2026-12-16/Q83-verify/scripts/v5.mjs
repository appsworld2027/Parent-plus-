import {load,save,rpc,http,get,short,out,KEY,URL_} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA;
// ADV25-3
const rs=await Promise.all(Array.from({length:100},()=>http('/rest/v1/rpc/record_page_event_by_ref',{body:{p_ref:'qa-q83-none',p_kind:'view'}})));
const c={};rs.forEach(r=>c[r.status]=(c[r.status]||0)+1);out('V-ADV25-3','FAIL(repro: no throttle)',JSON.stringify(c));
// ADV31 unicode child names
const names=['\u202EAarav Q83','Aar\u200Dav Q83','Aar\u200Bav Q83','\u0410arav Q83','\uFF21arav Q83','Aarav Q83'];
let acc=0;for(const n of names){const r=await rpc('save_student_profile',{target_academy:A.academy,target_student:crypto.randomUUID(),student_name:n,age_years:8,guardian_name:'QA G',guardian_email:null,guardian_phone:'9000000084',batch_ids:[A.batch],student_level:'unassessed'},A.token);if(r.status===200)acc++;}
const rd=await get('students?select=name&academy_id=eq.'+A.academy,A.token);
out('V-ADV31-1',acc>=6?'FAIL(repro)':'PASS',`accepted ${acc}/${names.length}; stored names ${JSON.stringify(rd.body.map(x=>[...x.name].map(ch=>ch.charCodeAt(0)>127?'\\u'+ch.charCodeAt(0).toString(16):ch).join('')))}`);
const pr=await rpc('coach_persona_save',{patch:{displayName:'\u202EAcme Q83'}},B.token);const pd=await get('coach_persona?select=display_name',B.token);
out('V-ADV31-2',pr.status===204?'FAIL(repro)':'PASS',`save ${pr.status}; stored ${JSON.stringify(pd.body).replace(/[^\x20-\x7e]/g,m=>'\\u'+m.charCodeAt(0).toString(16))}`);
// ADV40-10b capacity
const k=[];for(let i=0;i<4;i++){const st=crypto.randomUUID();const r=await rpc('save_student_profile',{target_academy:B.academy,target_student:st,student_name:'Cap Q83 '+i,age_years:7,guardian_name:'QA G',guardian_email:null,guardian_phone:'9000000085',batch_ids:[],student_level:'unassessed'},B.token);k.push(r.body);}
const adds=await Promise.all(k.map(id=>rpc('add_batch_students',{target_academy:B.academy,target_batch:B.batch,student_ids:[id]},B.token)));
const en=await get('enrolments?select=student_id&batch_id=eq.'+B.batch+'&ends_on=is.null',B.token);
out('V-ADV40-10b',en.body.length>2?'FAIL(repro)':'PASS',`adds ${adds.map(a=>a.status)} ${short(adds[0].body,80)}; active enrolments in cap-2 batch ${en.body.length}`);
