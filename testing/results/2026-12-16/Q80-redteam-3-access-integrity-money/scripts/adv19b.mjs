import {load,rpc,get,short,T,P,denied} from './lib.mjs';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA,CS=s.coachStaff;
const KEY=/user_id|phone|email|guardian|owner_id|academy_id|child_name/i;
await T('Q80-ADV19-02','ADV-19','anon','get_shared_coach_page(valid token)','Returns the public page and only whitelisted public fields (no user_id, phone, email, academy_id, children)','rpc get_shared_coach_page with ownerB published page token as anon',async()=>{
 const r=await rpc('get_shared_coach_page',{p_token:B.pageToken});const str=JSON.stringify(r.body);const leak=str.match(KEY);
 return P(r.status===200&&r.body&&str.length>50&&!leak,`status ${r.status} len ${str.length} keys ${Object.keys(r.body||{}).join(',')} leak=${leak?leak[0]:'none'}`,'private field in guest output or no page: '+(leak&&leak[0]),'S2');});
await T('Q80-ADV19-03','ADV-19','anon','public_coach_page_v2(slug)','Returns the published page with only whitelisted public fields','rpc public_coach_page_v2 p_ref=slug of ownerB as anon',async()=>{
 const r=await rpc('public_coach_page_v2',{p_ref:B.slug});const str=JSON.stringify(r.body);const leak=str.match(KEY);
 return P(r.status===200&&r.body&&str.length>50&&!leak,`status ${r.status} len ${str.length} keys ${Object.keys(r.body||{}).join(',')} leak=${leak?leak[0]:'none'}`,'private field leaked or no page','S2');});
await T('Q80-ADV19-05','ADV-19','anon + parent + other coach + removed staff','coach_overview_summary','Academy A overview is denied or returns only the empty shape for anon, parent A, coach B, removed staff; owner (control) gets non-empty data','rpc coach_overview_summary p_academy=A.academy as each; compare with owner',async()=>{
 const args={p_academy:A.academy,p_tz:'Asia/Kolkata',p_now:new Date().toISOString()};
 const a=await rpc('coach_overview_summary',args),o=await rpc('coach_overview_summary',args,A.token);
 const empty=async t=>{const r=await rpc('coach_overview_summary',args,t);return denied(r)||Object.values(r.body||{}).every(v=>Array.isArray(v)&&v.length===0);};
 const res=[denied(a),await empty(PA.token),await empty(B.token),await empty(CS.token)];
 return P(res.every(Boolean)&&JSON.stringify(o.body).includes('2026-12-20'),`denied/empty: anon ${res[0]} parent ${res[1]} coachB ${res[2]} removedStaff ${res[3]}; owner control has fee row`,'non-owner receives overview data','S1');});
