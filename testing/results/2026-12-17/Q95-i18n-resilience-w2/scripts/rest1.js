const L=require('./lib');(async()=>{const t=await L.token('qa-q95-coach@example.test');const h={Authorization:'Bearer '+t};
for(const path of ['/rest/v1/coach_persona?select=*','/rest/v1/provider_profiles?select=*','/rest/v1/profiles?select=*']){const r=await L.api(path,{headers:h});console.log(path,r.s,r.t.slice(0,700));}
})()
