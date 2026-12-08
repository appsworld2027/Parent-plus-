import {api} from './lib5.mjs';
export default async function({parent:page,coach,L,log,q}){
  const g=await api(page,'POST','/rest/v1/rpc/get_parent_today_signals',{}); log('today signals: '+g.status+' '+g.body.slice(0,400));
  const row=JSON.parse(g.body)[0]||{}; const S=row.session_id,T=row.student_id; log('keys '+Object.keys(row).join(','));
  const C=async(fn,b,opts,pg=page)=>{ const r=await api(pg,'POST','/rest/v1/rpc/'+fn,b,opts); return r.status+' '+r.body.slice(0,150); };
  log('bad kind: '+await C('send_parent_signal',{target_session:S,target_student:T,signal:'angry'}));
  log('empty kind: '+await C('send_parent_signal',{target_session:S,target_student:T,signal:''}));
  log('empty ids: '+await C('send_parent_signal',{target_session:'',target_student:'',signal:'late'}));
  log('wrong child id: '+await C('send_parent_signal',{target_session:S,target_student:'00000000-0000-4000-8000-000000000001',signal:'late'}));
  log('wrong session: '+await C('send_parent_signal',{target_session:'00000000-0000-4000-8000-000000000001',target_student:T,signal:'late'}));
  log('signed out: '+await C('send_parent_signal',{target_session:S,target_student:T,signal:'late'},{noauth:true}));
  log('coach calls: '+await C('send_parent_signal',{target_session:S,target_student:T,signal:'late'},{},coach));
  log('valid kinds sample from UI code: see UI step');
}
