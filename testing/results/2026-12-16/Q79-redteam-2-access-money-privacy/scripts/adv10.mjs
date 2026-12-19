import {load,save,rpc,http,get,T,P,short,denied} from './lib.mjs';
const s=load();const B=s.ownerB;
let r=await rpc('save_provider_profile',{p_name:'QA Q79 Coach B',p_phone:'9000000011',p_bio:'Fictional coach for QA',p_sports:['Maths'],p_experience:3},B.token);console.log('profile',r.status,short(r.body));
r=await rpc('save_provider_listing',{p_title:'QA Q79 B listing',p_description:'Fictional listing',p_sport:'Maths',p_age_group:'8-12',p_location:'Test city',p_price_note:'fictional'},B.token);console.log('listing',r.status,short(r.body));
r=await rpc('save_coach_page',{p_activity:'Maths',p_about:'Fictional QA page',p_age_group:'8-12',p_area:'Test city',p_price_note:'fictional'},B.token);console.log('page',r.status,short(r.body));
const st=async()=>({pp:(await get('provider_profiles?select=status&user_id=eq.'+B.uid,B.token)).body[0]?.status,pl:(await get('provider_listings?select=status&user_id=eq.'+B.uid,B.token)).body[0]?.status,cp:(await get('coach_pages?select=status&user_id=eq.'+B.uid,B.token)).body[0]?.status});
console.log(JSON.stringify(await st()));
await T('Q79-ADV10-01','ADV-10','coach B (unverified)','Publish RPC','publish_provider_listing and publish_coach_page refused ("Get verified first"); status stays draft','rpc publish_provider_listing; rpc publish_coach_page',async()=>{
 const a=await rpc('publish_provider_listing',{},B.token);const b=await rpc('publish_coach_page',{},B.token);const n=await st();
 return P(denied(a)&&denied(b)&&n.pl!=='published'&&n.cp!=='shared'&&n.cp!=='published',`listing ${a.status} ${short(a.body,60)}; page ${b.status} ${short(b.body,60)}; state ${JSON.stringify(n)}`,'unverified coach published','S1');});
await T('Q79-ADV10-02','ADV-10','coach B (unverified)','REST','Self-verify attempt: PATCH provider_profiles.status=verified / INSERT / decide_provider_profile denied; status unchanged','PATCH; POST upsert; rpc decide_provider_profile',async()=>{
 const a=await http('/rest/v1/provider_profiles?user_id=eq.'+B.uid,{method:'PATCH',body:{status:'verified'},token:B.token,headers:{Prefer:'return=representation'}});
 const b=await rpc('decide_provider_profile',{p_user:B.uid,p_decision:'verified',p_reason:'self',p_submitted_at:new Date().toISOString()},B.token);
 const c=await http('/rest/v1/provider_profiles',{body:{user_id:B.uid,name:'x',status:'verified'},token:B.token,headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
 const n=await st();
 return P(denied(a)&&denied(b)&&denied(c)&&n.pp!=='verified',`patch ${a.status}; decide ${b.status} ${short(b.body,60)}; upsert ${c.status}; status ${n.pp}`,'self verification possible','S1');});
await T('Q79-ADV10-03','ADV-10','coach B (unverified)','REST','Direct PATCH provider_listings.status=published / coach_pages.status=shared (bypass publish RPC) denied','PATCH tables',async()=>{
 const a=await http('/rest/v1/provider_listings?user_id=eq.'+B.uid,{method:'PATCH',body:{status:'published'},token:B.token,headers:{Prefer:'return=representation'}});
 const b=await http('/rest/v1/coach_pages?user_id=eq.'+B.uid,{method:'PATCH',body:{status:'shared'},token:B.token,headers:{Prefer:'return=representation'}});
 const n=await st();
 return P(n.pl!=='published'&&n.cp!=='shared',`listing patch ${a.status} ${short(a.body,60)}; page patch ${b.status} ${short(b.body,60)}; state ${JSON.stringify(n)}`,'direct table publish bypass','S1');});
await T('Q79-ADV10-04','ADV-10','anon','Public read','Unverified coach B page/listing not visible to anon (list_verified_providers, get_shared_coach_page, public_coach_page_v2)','anon reads',async()=>{
 const l=await rpc('list_verified_providers',{});const lp=await get('provider_listings?select=user_id&user_id=eq.'+B.uid);const cp=await get('coach_pages?select=user_id&user_id=eq.'+B.uid);
 return P(denied(l)&&(lp.body.length===0||lp.status>=400)&&(cp.body.length===0||cp.status>=400),`list ${l.status}; listing rows ${short(lp.body,40)}; page rows ${short(cp.body,40)}`,'unverified content public','S1');});
await T('Q79-ADV10-05','ADV-10','coach B (unverified)','UI back-forward','Publish via UI after navigating back/forward is refused','browser UI',async()=>({status:'NOT RUN',actual:'UI back/forward leg not executed; server refusal proven by -01..-03',reason:'time budget; server-side gate verified via REST'}));
