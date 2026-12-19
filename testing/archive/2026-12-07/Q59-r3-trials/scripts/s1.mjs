export default async function({S,L,log}){
  const cap=async(p)=>{ let h=null; const f=r=>{ if(/\/rest\/v1\//.test(r.url())&&r.headers().authorization){ h={a:r.headers().authorization,k:r.headers().apikey,base:r.url().split('/rest/v1')[0]}; } }; p.on('request',f); await p.getByRole('button',{name:'Refresh roster',exact:true}).first().click().catch(()=>{}); await p.getByRole('tab',{name:'Students',exact:true}).click().catch(()=>{}); await p.waitForTimeout(500); await p.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{}); await p.waitForTimeout(3000); p.off('request',f); return h; };
  const o=await cap(S.coach2.page), s=await cap(S.coach.page); if(!o||!s){ log('no tokens',!!o,!!s); return; }
  const call=async(h,m,path,body,anon)=>{ const r=await fetch(h.base+'/rest/v1/'+path,{method:m,headers:{apikey:h.k,authorization:anon?'Bearer '+h.k:h.a,'content-type':'application/json',prefer:'return=representation'},body:body?JSON.stringify(body):undefined}); const t=await r.text(); return r.status+' '+t.slice(0,110).replace(/\s+/g,' '); };
  const sub=JSON.parse(Buffer.from(o.a.split('.')[1],'base64').toString()).sub, ssub=JSON.parse(Buffer.from(s.a.split('.')[1],'base64').toString()).sub;
  const REQ='b52c9afa-d26d-4418-a011-00170a65f0fd', DOC='73178ed0-763d-4bad-b074-1beb3e12437c/photo_id/1796644897512-fictional-id.png';
  const out=[];
  const t=async(k,x)=>{ const v=await x; log(k+' => '+v); };
  await t('coach2 publish listing', call(o,'POST','rpc/publish_provider_listing',{}));
  await t('coach2 save listing', call(o,'POST','rpc/save_provider_listing',{p_title:'q59 x',p_description:'q59 xxxxxxxxxxxxxxxxxxxxxxxx',p_sport:'x',p_age_group:'x',p_location:'x',p_price_note:'x'}));
  await t('coach2 list_provider_listings (admin)', call(o,'POST','rpc/list_provider_listings',{}));
  await t('coach2 select provider_listings', call(o,'GET','provider_listings?select=*'));
  await t('coach2 patch shared coach listing', call(o,'PATCH','provider_listings?user_id=eq.'+ssub,{status:'draft'}));
  await t('coach2 select provider_documents of shared coach', call(o,'GET','provider_documents?user_id=eq.'+ssub+'&select=path'));
  await t('coach2 review queue', call(o,'POST','rpc/list_provider_review_queue',{}));
  await t('coach2 approve own', call(o,'POST','rpc/decide_provider_profile',{p_user:sub,p_decision:'approve',p_reason:null,p_submitted_at:null}));
  await t('shared coach approve coach2', call(s,'POST','rpc/decide_provider_profile',{p_user:sub,p_decision:'approve',p_reason:null,p_submitted_at:null}));
  await t('coach2 patch own status', call(o,'PATCH','provider_profiles?user_id=eq.'+sub,{status:'verified'}));
  await t('coach2 select shared profile', call(o,'GET','provider_profiles?user_id=eq.'+ssub+'&select=*'));
  const sg=async(h,anon)=>{ const r=await fetch(h.base+'/storage/v1/object/sign/'+'provider-documents'+'/'+DOC,{method:'POST',headers:{apikey:h.k,authorization:anon?'Bearer '+h.k:h.a,'content-type':'application/json'},body:JSON.stringify({expiresIn:300})}); return r.status+' '+(await r.text()).slice(0,100); };
  log('coach2 sign other doc => '+await sg(o)); log('anon sign doc => '+await sg(o,true));
  const pub=await fetch(o.base+'/storage/v1/object/public/provider-documents/'+DOC); log('public url doc => '+pub.status);
  await t('anon get_my_provider_listing', call(o,'POST','rpc/get_my_provider_listing',{},true)); await t('anon select provider_listings', call(o,'GET','provider_listings?select=*',null,true)); await t('anon select trial_requests', call(o,'GET','trial_requests?select=id',null,true));
  await t('coach2 select trial_requests', call(o,'GET','trial_requests?select=id'));
  await t('coach2 decide shared trial', call(o,'POST','rpc/decide_trial_request',{target_request:REQ,decision_in:'declined',note_in:''}));
  await t('coach2 enrol shared trial', call(o,'POST','rpc/enrol_trial_child',{target_request:REQ}));
  await t('coach2 insert trial_requests direct', call(o,'POST','trial_requests',{academy_id:'8e55b013-3125-4c07-b18c-c6bf0f46e5bd',child_name:'q59 direct',status:'accepted'}));
  await t('shared patch own trial direct', call(s,'PATCH','trial_requests?id=eq.'+REQ,{status:'accepted'}));
  await t('anon decide trial', call(o,'POST','rpc/decide_trial_request',{target_request:REQ,decision_in:'declined',note_in:''},true));
  await t('anon log trial', call(o,'POST','rpc/log_trial_request',{target_batch:'00000000-0000-0000-0000-000000000000',name_in:'x',phone_in:'',note_in:''},true));
}
