import {load,save,rpc,http,get} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();
for(const [p,o] of [['parentA','ownerA'],['parentB','ownerB']]){
  const fam=s[p].family||crypto.randomUUID(),child=crypto.randomUUID();
  let r=await http('/rest/v1/parent_families?on_conflict=owner_id',{body:{id:fam,owner_id:s[p].uid,parent_name:'QA Parent '+p,name:'QA-Q79-Family-'+p,timezone:'Asia/Kolkata'},token:s[p].token,headers:{Prefer:'return=minimal,resolution=ignore-duplicates'}});console.log('fam',r.status,JSON.stringify(r.body).slice(0,150));
  r=await http('/rest/v1/family_children',{body:{id:child,family_id:fam,name:'QA Q79 Child '+o,born_on:'2018-05-05',color:'sky'},token:s[p].token,headers:{Prefer:'return=minimal'}});console.log('child',r.status,JSON.stringify(r.body).slice(0,150));
  s[p].family=fam;s[p].child=child;
  r=await rpc('claim_parent_link',{invite_code:s[o].invite,target_child:child},s[p].token);console.log('claim',r.status,JSON.stringify(r.body).slice(0,150));
  s[p].request=r.body;
  r=await rpc('review_parent_connection_request',{target_request:s[p].request,approve:true},s[o].token);console.log('approve',r.status,JSON.stringify(r.body).slice(0,150));
  s[p].link=r.body;
}
save(s);
