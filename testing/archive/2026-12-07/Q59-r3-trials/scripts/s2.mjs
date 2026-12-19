export default async function({S,L,log}){
  const cap=async(p)=>{ let h=null; const f=r=>{ if(/\/rest\/v1\//.test(r.url())&&r.headers().authorization){ h={a:r.headers().authorization,k:r.headers().apikey,base:r.url().split('/rest/v1')[0]}; } }; p.on('request',f); await p.getByRole('button',{name:'Refresh roster',exact:true}).first().click().catch(()=>{}); await p.getByRole('tab',{name:'Students',exact:true}).click().catch(()=>{}); await p.waitForTimeout(500); await p.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{}); await p.waitForTimeout(3000); p.off('request',f); return h; };
  const o=await cap(S.coach2.page), s=await cap(S.coach.page); if(!o||!s){ log('no tokens',!!o,!!s); return; }
  const call=async(h,m,path,body,anon)=>{ const r=await fetch(h.base+'/rest/v1/'+path,{method:m,headers:{apikey:h.k,authorization:anon?'Bearer '+h.k:h.a,'content-type':'application/json',prefer:'return=representation'},body:body?JSON.stringify(body):undefined}); const t=await r.text(); return r.status+' '+t.slice(0,110).replace(/\s+/g,' '); };
  const sub=JSON.parse(Buffer.from(o.a.split('.')[1],'base64').toString()).sub, ssub=JSON.parse(Buffer.from(s.a.split('.')[1],'base64').toString()).sub;
  const REQ='b52c9afa-d26d-4418-a011-00170a65f0fd', DOC='73178ed0-763d-4bad-b074-1beb3e12437c/photo_id/1796644897512-fictional-id.png';
  const out=[];
  const t=async(k,x)=>{ const v=await x; log(k+' => '+v); };
  await t('coach2 decide shared trial', call(o,'POST','rpc/decide_trial_request',{target_request:REQ,decision:'declined',note_in:''}));
  await t('coach2 enrol shared trial', call(o,'POST','rpc/enrol_trial_child',{target_request:REQ,guardian_name_in:'x',confirm_new_child:true}));
  await t('anon decide trial', call(o,'POST','rpc/decide_trial_request',{target_request:REQ,decision:'declined',note_in:''},true));
  const sg=async(h,anon)=>{ const r=await fetch(h.base+'/storage/v1/object/sign/'+'provider-documents'+'/'+DOC,{method:'POST',headers:{apikey:h.k,authorization:anon?'Bearer '+h.k:h.a,'content-type':'application/json'},body:JSON.stringify({expiresIn:300})}); return r.status+' '+(await r.text()).slice(0,100); };
  log('OWNER sign own doc (control) => '+await sg(s)); log('coach2 sign other doc => '+await sg(o)); log('anon sign doc => '+await sg(o,true));
  const pub=await fetch(o.base+'/storage/v1/object/public/provider-documents/'+DOC); log('public url doc => '+pub.status);
}
