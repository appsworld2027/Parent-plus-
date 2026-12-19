import {load,save,rpc,http,get,rec,short,KEY,URL_} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera;
for(const d of [2,5]){const b=new Date(Date.now()+d*864e5);const e=new Date(b.getTime()+36e5);
 const r=await rpc('save_class_session',{target_academy:A.academy,target_session:crypto.randomUUID(),target_batch:A.batch,begins_at:b.toISOString(),finishes_at:e.toISOString(),class_room:'Hall',class_status:'scheduled'},A.token);console.log('sess',r.status);}
const bn=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{name:'Saturday Sketch Club'},token:A.token,headers:{Prefer:'return=minimal'}});console.log('rename',bn.status);
const f=await rpc('get_shared_coach_faq_by_ref',{p_ref:A.slug});console.log(f.status,JSON.stringify(f.body).slice(0,900));
const txt=JSON.stringify(f.body);const m=txt.match(/seats?[^"]*Saturday Sketch Club[^"]*/gi)||[];
const dup=(txt.match(/Saturday Sketch Club/g)||[]).length;
rec('QA-DEF-6320',dup>1?'STILL FAILS':(dup===1?'FIXED ON THIS BUILD':'BLOCKED'),`batch 'Saturday Sketch Club' with 2 scheduled sessions in next 14 days; get_shared_coach_faq_by_ref: class name occurs ${dup} times. Snippet: ${(txt.match(/[^"]*Saturday Sketch Club[^"]*/)||[''])[0].slice(0,200)}`,{surface:'public FAQ RPC'});
