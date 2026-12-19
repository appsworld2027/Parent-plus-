import {load,save,rpc,short} from './lib.mjs';
const s=load();
const sl={ownerA:'brightmaths-rs-1216',ownerB:'brightmaths-kp-1216',flagCoach:'brightmaths-mv-1216'};
for(const k of ['ownerA','ownerB','flagCoach']){const t=s[k].token;
 let r=await rpc('save_coach_page_v2',{p:{slug:sl[k],experience:'Five years teaching maths',philosophy:'Patient and clear',qualifications:'B.Ed',teaching_modes:['home'],programmes:[],contact_channels:['whatsapp']}},t);console.log(k,'v2',r.status);
 r=await rpc('publish_coach_page',{},t);console.log('publish',r.status,r.body.published,r.body.status,JSON.stringify(r.body.field_errors));
 s[k].slug=sl[k];s[k].pageToken=r.body.token;}
save(s);
