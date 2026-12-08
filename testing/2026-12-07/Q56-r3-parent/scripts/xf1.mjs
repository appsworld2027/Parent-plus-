import {api} from './lib5.mjs';
export default async function({parent,pages,L,log,signIn}){
  const p2=pages.parent2; const CH='ce029a6f-b724-427f-b53c-a35a0446f69b',LINK='ca85a98e-2a77-4c35-bff5-3163bc09dcaf',H='aadf4f76-e6ca-4ddf-a3c8-7e0bd06662d3',STU='02136fd5-ab7f-4f31-91e4-adc7fde7fcba',SES='c2cddccd-622d-4d40-8f3e-42ff5c4258c2';
  const Q=async(l,pg,m,p,b,o)=>{ const r=await api(pg,m,p,b,o); log(l+': '+r.status+' '+r.body.slice(0,140).replace(/\s+/g,' ')); };
  await Q('own parent feed (control)',parent,'GET','/rest/v1/parent_feedback_feed?select=id,child_id&limit=5');
  await Q('parent2 feed for Ria child id',p2,'GET',`/rest/v1/parent_feedback_feed?select=id,child_id,snapshot&child_id=eq.${CH}`);
  await Q('parent2 feed unfiltered',p2,'GET','/rest/v1/parent_feedback_feed?select=id,child_id');
  await Q('signed-out feed',parent,'GET',`/rest/v1/parent_feedback_feed?select=id&child_id=eq.${CH}`,null,{noauth:true});
  await Q('parent2 family_messages of Ria link',p2,'GET',`/rest/v1/family_messages?select=id,body&link_id=eq.${LINK}`);
  await Q('parent2 send message into Ria link',p2,'POST','/rest/v1/rpc/send_family_message',{target_link:LINK,body_in:'intruder probe'});
  await Q('parent2 react to Ria handoff',p2,'POST','/rest/v1/rpc/react_to_feedback',{target_handoff:H,reaction_kind:'thanks'});
  await Q('parent2 attendance of Ria child',p2,'POST','/rest/v1/rpc/get_parent_attendance_sessions',{target_child:CH,target_day:'2026-12-07',after_start:null,after_id:null});
  await Q('parent2 signal for Ria student',p2,'POST','/rest/v1/rpc/send_parent_signal',{target_session:SES,target_student:STU,signal:'running_late'});
  await Q('parent2 read parent_signals',p2,'GET',`/rest/v1/parent_signals?select=*&session_id=eq.${SES}`);
  await Q('parent2 read feedback_reactions',p2,'GET',`/rest/v1/feedback_reactions?select=*&handoff_id=eq.${H}`);
  await Q('parent2 mark Ria thread read',p2,'POST','/rest/v1/rpc/mark_family_thread_read',{target_link:LINK});
  await Q('parent2 list parent_children rows',p2,'GET','/rest/v1/parent_children?select=id,name');
  await Q('parent2 read Ria child',p2,'GET',`/rest/v1/parent_children?select=id,name&id=eq.${CH}`);
  await Q('signed-out messages',parent,'GET',`/rest/v1/family_messages?select=id&link_id=eq.${LINK}`,null,{noauth:true});
}
