export function trace(page,ev,re=/rpc\/|rest\/v1\/|storage\/v1|functions\/v1/){ const T=()=>new Date().toISOString().slice(11,23);
 page.on('requestfinished',async r=>{ if(re.test(r.url())&&r.method()!=='OPTIONS'){ const res=await r.response(); ev.push(T()+' '+r.method()+' '+res?.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' REQ '+(r.postData()||'').slice(0,200)+' RES '+((await res?.text().catch(()=>''))||'').slice(0,250)); }});
 page.on('requestfailed',r=>{ if(/supabase\.co/.test(r.url())) ev.push(T()+' FAIL '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+r.failure()?.errorText); });
 return T; }
