import {load,save,rpc,short} from './lib.mjs';
const s=load();
for(const k of ['ownerA','ownerB','flagCoach']){const t=s[k].token;
 let r=await rpc('save_coach_page_v2',{p:{slug:'qa-q80-'+k.toLowerCase(),experience:'Five years teaching maths',philosophy:'Patient and clear',qualifications:'B.Ed',teaching_modes:['home'],programmes:[],contact_channels:['whatsapp']}},t);console.log(k,'v2',r.status,short(r.body,200));
 r=await rpc('publish_coach_page',{},t);console.log('publish',r.status,short(r.body,250));
 s[k].pub=r.body;}
save(s);
