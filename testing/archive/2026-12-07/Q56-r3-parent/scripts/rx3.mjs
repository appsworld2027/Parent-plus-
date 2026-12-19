import {api} from './lib5.mjs';
export default async function({parent:page,log}){
  const h='aadf4f76-e6ca-4ddf-a3c8-7e0bd06662d3'; const R=async(k)=>{const r=await api(page,'POST','/rest/v1/rpc/react_to_feedback',{target_handoff:h,reaction_kind:k}); return r.status+' '+r.body.slice(0,80)};
  for(let i=0;i<3;i++){ const rs=await Promise.all([R('thanks'),R('helpful'),R('will_try')]); log('round '+i+': '+rs.join(' | ')); const rows=await api(page,'GET','/rest/v1/feedback_reactions?select=*&limit=10'); log('rows: '+rows.body.slice(0,260)); }
}
