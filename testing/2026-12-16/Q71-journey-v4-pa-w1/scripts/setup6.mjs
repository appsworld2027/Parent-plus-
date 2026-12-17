import {rpc,get,load,save,uuid,short,signin,http} from './lib.mjs';
await signin('coach');const s=load();const C=s.coach;C.o={};
const step=async(n,f)=>{const t=Date.now();const r=await f();console.log(n,r.status,short(r.body,110),Date.now()-t,'ms');return r;};
const obs=async(k,kid,text,status)=>{const id=uuid();const r=await step('obs '+k,()=>rpc('save_observation',{target_academy:C.academy,target_observation:id,expected_revision:0,target_batch:C.batch,target_session:null,audience_kind:'student',recipient_ids:[C.kids[kid]],note_text:text,desired_status:status},C.token));C.o[k]={id,rev:r.body?.revision??1};return id;};
await obs('draftA1','a1','QA71DRAFT secret draft note for Ria','draft');
await obs('pubA1','a1','QA71PUBLISHED Ria worked on shading today','recorded');
await obs('pubA2','a2','QA71PUBLISHED Kabir practised colour mixing','recorded');
await obs('pubB1','b1','QA71PUBLISHED Meera (other family) note','recorded');
save(s);
for(const k of ['pubA1','pubA2','pubB1']){const kid={pubA1:'a1',pubA2:'a2',pubB1:'b1'}[k];await step('queue '+k,()=>rpc('queue_parent_feedback',{target_academy:C.academy,target_observation:C.o[k].id,expected_revision:C.o[k].rev,target_request:uuid(),selected_students:[C.kids[kid]],selected_media:[]},C.token));}
save(s);
