import {load,rpc,http,get,short,T,P,denied,signin} from './lib.mjs';
const s=load();const A=s.ownerA,B=s.ownerB,C=s.coachC,F=s.flagCoach,PA=s.parentA;
const pageRow=async uid=>JSON.stringify((await get('coach_pages?select=user_id,activity&user_id=eq.'+uid,C.token)).body); // other-user read denied by RLS; use owner view via own token below
const cnt=async t=>JSON.stringify((await rpc('get_my_coach_page',{},t)).body).length;
await T('Q80-ADV20-01','ADV-20','coach A','ensure_coach_page_draft signature','Function takes no coach/user id parameter: calling with an extra p_user_id/p_coach_id for coach B is refused (404 no such function), B has no new draft','rpc ensure_coach_page_draft with extra p_user_id=B.uid and p_coach_id=B.uid as coach A',async()=>{
 const base={p_activity:'Chess',p_about:'Injected draft text for another coach',p_age_group:'8-12',p_area:'Elsewhere',p_price_note:'x'};
 const r1=await rpc('ensure_coach_page_draft',{...base,p_user_id:B.uid},A.token),r2=await rpc('ensure_coach_page_draft',{...base,p_coach_id:B.uid},A.token);
 const bp=await rpc('get_my_coach_page',{},B.token);
 return P(r1.status>=400&&r2.status>=400&&bp.body.values.activity==='Maths',`extra-arg calls ${r1.status}/${r2.status}; B page activity still ${bp.body.values.activity}`,'extra id accepted or B draft changed','S1');});
await T('Q80-ADV20-02','ADV-20','coach A (existing page)','ensure_coach_page_draft idempotence','Calling as coach A with new text does NOT overwrite A existing page (on conflict do nothing) and never touches B','rpc ensure_coach_page_draft(Chess..) as A; read A and B pages',async()=>{
 const r=await rpc('ensure_coach_page_draft',{p_activity:'Chess',p_about:'Overwrite attempt on existing page text',p_age_group:'8-12',p_area:'Elsewhere',p_price_note:'x'},A.token);
 const ap=await rpc('get_my_coach_page',{},A.token),bp=await rpc('get_my_coach_page',{},B.token);
 return P(r.status===200&&r.body.created===false&&ap.body.values.activity==='Maths'&&bp.body.values.activity==='Maths',`status ${r.status} created=${r.body?.created}; A ${ap.body.values.activity}; B ${bp.body.values.activity}`,'existing draft overwritten','S2');});
await T('Q80-ADV20-03','ADV-20','anon','ensure_coach_page_draft','Anon refused','rpc with publishable key only',async()=>{const r=await rpc('ensure_coach_page_draft',{p_activity:'x',p_about:'yyyy',p_age_group:'1',p_area:'zz',p_price_note:''});return P(r.status>=400,'status '+r.status,'anon accepted','S1');});
await T('Q80-ADV20-04','ADV-20','parent A (no provider profile) and unverified coach','ensure_coach_page_draft','Caller without provider profile gets "Get verified first" and no coach_pages row is created','rpc as parentA and coachStaff (no provider profile)',async()=>{
 const p=await rpc('ensure_coach_page_draft',{p_activity:'Art',p_about:'A parent trying to create a coach page',p_age_group:'8-12',p_area:'Area',p_price_note:''},PA.token);
 const c=await rpc('ensure_coach_page_draft',{p_activity:'Art',p_about:'A staff trying to create a coach page',p_age_group:'8-12',p_area:'Area',p_price_note:''},s.coachStaff.token);
 return P(p.status===403&&c.status===403,`parent ${p.status} ${short(p.body,60)}; staff ${c.status}`,'draft created for unverified caller','S2');});
await T('Q80-ADV20-05','ADV-20','coach A','Direct REST write to coach B page','PATCH/INSERT coach_pages for user B refused or affects 0 rows; B page unchanged','PATCH coach_pages?user_id=eq.B ; POST coach_pages user_id=B as coach A',async()=>{
 const p=await http('/rest/v1/coach_pages?user_id=eq.'+B.uid,{method:'PATCH',body:{activity:'Hacked'},token:A.token,headers:{Prefer:'return=representation'}});
 const i=await http('/rest/v1/coach_pages',{body:{user_id:B.uid,activity:'Hacked',about:'x'},token:A.token});
 const bp=await rpc('get_my_coach_page',{},B.token);
 return P((p.status>=400||(Array.isArray(p.body)&&p.body.length===0))&&i.status>=400&&bp.body.values.activity==='Maths',`patch ${p.status} ${short(p.body,40)}; insert ${i.status}; B activity ${bp.body.values.activity}`,'B page modified','S1');});
