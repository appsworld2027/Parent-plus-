import {load,save,rpc,http,get,T,P,short,denied} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,pA=s.parentA,pB=s.parentB;const uid=()=>crypto.randomUUID();
const yStudent=(await get('students?select=id,name&academy_id=eq.'+A.academy+'&name=eq.QA Q79 Child Y',A.token)).body[0]?.id;
const obs=async(student,text)=>{const id=uid();const r=await rpc('save_observation',{target_academy:A.academy,target_observation:id,expected_revision:0,target_batch:A.batch,target_session:null,audience_kind:'student',recipient_ids:[student],note_text:text,desired_status:'recorded'},A.token);return {id,r}};
const queue=async(id,student)=>rpc('queue_parent_feedback',{target_academy:A.academy,target_observation:id,expected_revision:1,target_request:uid(),selected_students:[student],selected_media:[]},A.token);
const o1=await obs(A.student,'Fictional note: worked well on fractions today.');console.log('obs1',o1.r.status,short(o1.r.body,100));
const q1=await queue(o1.id,A.student);console.log('queue1',q1.status,short(q1.body,150));
const o2=await obs(yStudent,'Fictional note for an unconnected child.');console.log('obs2',o2.r.status);
const q2=await queue(o2.id,yStudent);console.log('queue2',q2.status,short(q2.body,150));
const preview=async(student)=>(await get('parent_feedback_handoffs?select=id,state,snapshot&academy_id=eq.'+A.academy+'&student_id=eq.'+student+'&state=eq.available_to_parent',A.token)).body;
await T('Q79-ADV41-01','ADV-41','coach A + parent A','Preview vs parent app','Coach "what this parent sees" set (handoffs available_to_parent for the child) equals the parent app feed (parent_feedback_feed): same ids, same snapshot text','compare coach preview query vs parent feed for connected child',async()=>{
 const pv=await preview(A.student);const feed=(await get('parent_feedback_feed?select=id,snapshot',pA.token)).body;
 const a=JSON.stringify(pv.map(x=>[x.id,x.snapshot]).sort());const b=JSON.stringify(feed.map(x=>[x.id,x.snapshot]).sort());
 return P(pv.length>=1&&a===b,`coach preview ${pv.length} item(s); parent feed ${feed.length}; identical=${a===b}`,'preview differs from parent app','S2');});
await T('Q79-ADV41-02','ADV-41','coach A + parent A + parent B','Preview vs parent app','Unconnected child: coach preview shows nothing delivered; parent B (other family) and parent A see none of the unconnected child\'s feedback; handoff is held (awaiting_parent_link)','queue feedback for unlinked student Y; read preview and both parents feeds',async()=>{
 const pv=await preview(yStudent);const fa=(await get('parent_feedback_feed?select=id,snapshot',pA.token)).body;const fb=(await get('parent_feedback_feed?select=id,snapshot',pB.token)).body;
 const held=(await get('parent_feedback_handoffs?select=state&academy_id=eq.'+A.academy+'&student_id=eq.'+yStudent,A.token)).body;
 const leak=JSON.stringify(fa).includes('unconnected')||JSON.stringify(fb).includes('unconnected')||JSON.stringify(fb).includes('fractions');
 return P(pv.length===0&&!leak,`preview delivered ${pv.length}; handoff states ${JSON.stringify(held.map(h=>h.state))}; parentA feed ${fa.length}, parentB feed ${fb.length}; leak=${leak}`,'unconnected child content visible','S1');});
await T('Q79-ADV41-03','ADV-41','coach A','Observation guard','A note for child X that names another child (Child X text names "QA Q79 Child ownerA") is rejected before it can reach a parent','save_observation naming other child',async()=>{
 const o=await obs(yStudent,'Fictional: played with QA Q79 Child ownerA today');
 return P(denied(o.r),`status ${o.r.status} ${short(o.r.body,100)}`,'note naming another child accepted','S2');});
await T('Q79-ADV41-04','ADV-41','parent B / anon','Handoffs REST','Parent B and anon cannot read parent_feedback_handoffs of academy A directly','GET parent_feedback_handoffs as parentB / anon',async()=>{
 const a=await get('parent_feedback_handoffs?select=id',pB.token);const b=await get('parent_feedback_handoffs?select=id');
 return P((denied(a))&&denied(b),`parentB ${a.status} rows ${Array.isArray(a.body)?a.body.length:'-'}; anon ${b.status}`,'handoffs readable','S1');});
