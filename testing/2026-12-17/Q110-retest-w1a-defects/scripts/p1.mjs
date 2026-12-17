import {load,rpc,rec,short} from './lib.mjs';
const s=load();const out={};
for(const fn of ['public_coach_page_v2','get_page_batches_by_ref','get_shared_coach_faq_by_ref']){const ms=[],st={};for(let i=0;i<8;i++){const a=fn==='public_coach_page_v2'||fn==='get_page_batches_by_ref'||fn==='get_shared_coach_faq_by_ref'?{p_ref:s.ownera.slug}:{};const r=await rpc(fn,a,null,{timeout:60000});ms.push(r.ms);st[r.status]=(st[r.status]||0)+1;}
 out[fn]={status:st,ms:ms.join(',')};}
console.log(JSON.stringify(out,null,1));
import('node:fs').then(f=>f.writeFileSync('../evidence/Q110-perf-public-rpcs.json',JSON.stringify(out,null,1)));
