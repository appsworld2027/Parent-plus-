import {api} from './lib5.mjs';
export default async function({parent:page,coach,L,log,q}){
  const h='aadf4f76-e6ca-4ddf-a3c8-7e0bd06662d3'; const R=async(b,opts)=>{ const r=await api(page,'POST','/rest/v1/rpc/react_to_feedback',b,opts); return r.status+' '+r.body.slice(0,130); };
  log('missing handoff: '+await R({reaction_kind:'thanks'}));
  log('empty handoff: '+await R({target_handoff:'',reaction_kind:'thanks'}));
  log('bad uuid: '+await R({target_handoff:'not-a-uuid',reaction_kind:'thanks'}));
  log('random uuid: '+await R({target_handoff:'00000000-0000-4000-8000-000000000001',reaction_kind:'thanks'}));
  log('bad kind: '+await R({target_handoff:h,reaction_kind:'love'}));
  log('empty kind: '+await R({target_handoff:h,reaction_kind:''}));
  log('long kind 5000: '+await R({target_handoff:h,reaction_kind:'x'.repeat(5000)}));
  log('sql-ish kind: '+await R({target_handoff:h,reaction_kind:"thanks'; drop table x;--"}));
  log('signed out: '+await R({target_handoff:h,reaction_kind:'thanks'},{noauth:true}));
  log('COACH calls react: '+(await api(coach,'POST','/rest/v1/rpc/react_to_feedback',{target_handoff:h,reaction_kind:'thanks'})).body.slice(0,140));
  // duplicates / repeated: 3 quick identical valid calls
  const rs=await Promise.all([1,2,3].map(()=>R({target_handoff:h,reaction_kind:'will_try'}))); log('3 parallel valid: '+rs.join(' | '));
  const rows=await api(page,'GET','/rest/v1/feedback_reactions?select=*&limit=10'); log('own reaction rows: '+rows.status+' '+rows.body.slice(0,300));
}
